/**
 * ============================================================================
 *  OFFLINE.SERVICE — Núcleo del modo offline-first (Partes E + F del doc)
 * ============================================================================
 *
 *  FLUJO QUE IMPLEMENTA:
 *
 *  1) DETECCIÓN DE CONECTIVIDAD
 *     - @capacitor/network → getStatus() + listener 'networkStatusChange'.
 *     - `networkOnline`   = red real del dispositivo.
 *     - `simulatedOffline` = interruptor de demo (fuerza offline sin tocar la red).
 *     - `effectiveOnline`  = networkOnline && !simulatedOffline  → lo usa el sync.
 *
 *  2) GUARDADO LOCAL (siempre, online u offline — patrón offline-first)
 *     - saveRecord() genera id UUID, marca syncState 'pending' y persiste
 *       en @ionic/storage (IndexedDB con respaldo localStorage del navegador
 *       vía localforage — NO se usa localStorage directo).
 *     - Si hay conexión, además dispara sync() en segundo plano.
 *     - Sin conexión: el estado queda 'pending' y la UI muestra el toast
 *       "Estás sin conexión, tus datos se guardarán localmente".
 *
 *  3) SINCRONIZACIÓN AL RECUPERAR LA RED
 *     - Listener networkStatusChange → si pasó de offline a online → sync().
 *     - sync(): guard síncrono anti-doble-envío → solo envía 'pending'/'error'
 *       → cada registro pasa por 'syncing' → 'synced' (éxito) o 'error' (fallo,
 *       conservando todos los datos).
 *
 *  NOTA: este archivo es una COPIA DOCUMENTAL de src/modo_offline/offline.service.ts
 *  con comentarios ampliados. Si se modifica el original, regenerar esta copia.
 * ============================================================================
 */
import type { PluginListenerHandle } from '@capacitor/core';
import { Network } from '@capacitor/network';
import type { ConnectionStatus } from '@capacitor/network';
import { Drivers, Storage } from '@ionic/storage';

/**
 * Estados visibles de sincronización de un registro local.
 * Máquina de estados: pending → syncing → synced | error
 *  - pending  : guardado localmente, aún no enviado (o reintento pendiente)
 *  - syncing  : envío en curso (si la app muere aquí, init() lo revierte a pending)
 *  - synced   : el adaptador confirmó el envío (queda en lista hasta archivar)
 *  - error    : el adaptador falló; los datos se CONSERVAN para reintentar
 */
export type SyncState = 'pending' | 'syncing' | 'synced' | 'error';

export const SYNC_STATE_LABELS: Record<SyncState, string> = {
  pending: 'Pendiente de sincronización',
  syncing: 'Sincronizando',
  synced: 'Sincronizado',
  error: 'Error de sincronización',
};

export interface OfflineRecord {
  /** Identificador único (UUID) asignado al guardar localmente. */
  id: string;
  /** Payload genérico del registro. */
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  syncState: SyncState;
  /** Número de intentos de envío realizados. */
  attempts: number;
  /** Mensaje de error del último intento fallido (solo estado 'error'). */
  syncError?: string;
}

export interface SyncResult {
  sent: number;
  failed: number;
  archived: number;
  /** 'already-syncing' | 'offline' | null */
  skipped: 'already-syncing' | 'offline' | null;
}

export interface OfflineSnapshot {
  initialized: boolean;
  records: OfflineRecord[];
  archivedCount: number;
  /** Estado real de la red (@capacitor/network). */
  networkOnline: boolean;
  /** Modo simulación de offline (solo demostración). */
  simulatedOffline: boolean;
  /** Red real y sin simulación: lo que usa el proceso de sync. */
  effectiveOnline: boolean;
  syncing: boolean;
  lastSync: {
    at: string;
    sent: number;
    failed: number;
    archived: number;
    skipped: 'already-syncing' | 'offline' | null;
  } | null;
  lastSyncError: string | null;
}

/**
 * Adaptador de envío. Hoy existe solo una implementación de demostración
 * LOCAL. Cuando haya un backend real, inyectar una implementación que
 * realice el HTTP request al endpoint verdadero (ver setSyncAdapter).
 */
export interface SyncAdapter {
  name: string;
  /** Debe rechazar si el envío falla. El record.id sirve como clave de idempotencia. */
  send: (record: OfflineRecord) => Promise<void>;
}

/** Controles de la demo (fallo simulado y latencia del adaptador local). */
export const demoSyncControls = {
  /** Cuando es true, todos los envíos del adaptador demo fallan. */
  failAllSends: false,
  delayMs: 400,
};

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * ADAPTADOR DE DEMOSTRACIÓN LOCAL.
 * No envía datos a ningún servidor: solo simula un envío con latencia.
 * NO afirma sincronización real con un backend.
 */
export const demoSyncAdapter: SyncAdapter = {
  name: 'demo-local (sin backend)',
  send: async (record) => {
    await delay(demoSyncControls.delayMs);
    if (demoSyncControls.failAllSends) {
      throw new Error('Fallo simulado por el adaptador de demostración');
    }
    if (!record.id) {
      throw new Error('Registro sin identificador: no se puede enviar');
    }
  },
};

export interface OfflineServiceConfig {
  /** Nombre de la base local (útil para aislar tests). */
  storageName?: string;
  /** Adaptador de envío. Por defecto el adaptador local de demostración. */
  adapter?: SyncAdapter;
}

const RECORDS_KEY = 'offline:records';
const ARCHIVE_KEY = 'offline:archive';

type Listener = (snapshot: OfflineSnapshot) => void;

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

/**
 * Servicio offline-first.
 *
 * - Persiste registros en @ionic/storage (NO localStorage directo).
 * - Detecta cambios de conectividad con @capacitor/network
 *   (misma fuente que el hook useNetworkStatus existente).
 * - Al reconectar consulta los pendientes y los sincroniza una sola vez.
 * - Nunca reenvía registros ya sincronizados y no pierde datos ante errores.
 */
export class OfflineService {
  private readonly storageName: string;
  private adapter: SyncAdapter;
  private storage: Storage | null = null;
  private initPromise: Promise<void> | null = null;

  private records: OfflineRecord[] = [];
  private archive: OfflineRecord[] = [];

  private listeners = new Set<Listener>();
  private networkListener: PluginListenerHandle | null = null;

  private initialized = false;
  private networkOnline = true;
  private simulatedOffline = false;
  private isSyncing = false;
  private lastSync: OfflineSnapshot['lastSync'] = null;
  private lastSyncError: string | null = null;
  /** Caché del snapshot para que useSyncExternalStore reciba referencias estables. */
  private cachedSnapshot: OfflineSnapshot | null = null;

  constructor(config: OfflineServiceConfig = {}) {
    this.storageName = config.storageName ?? 'codexclub_db';
    this.adapter = config.adapter ?? demoSyncAdapter;
  }

  /** Inicializa Storage y el listener de red. Idempotente. */
  init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.doInit().catch((error) => {
        console.error('Error al inicializar offline.service:', error);
        // Permite reintentar en el siguiente init si algo falló.
        this.initPromise = null;
        throw error;
      });
    }
    return this.initPromise;
  }

  private async doInit(): Promise<void> {
    this.storage = new Storage({
      name: this.storageName,
      storeName: '_offline',
      // Usa los nombres de driver reales de localforage (IndexedDB con
      // respaldo en localStorage vía @ionic/storage — no localStorage directo).
      driverOrder: [Drivers.IndexedDB, Drivers.LocalStorage],
    });
    await this.storage.create();

    const storedRecords = (await this.storage.get(RECORDS_KEY)) as OfflineRecord[] | null;
    const storedArchive = (await this.storage.get(ARCHIVE_KEY)) as OfflineRecord[] | null;

    this.records = (storedRecords ?? []).map((record: OfflineRecord) =>
      // Recuperar registros que quedaron a medias si la app se cerró durante un sync.
      record.syncState === 'syncing' ? { ...record, syncState: 'pending' as SyncState } : record,
    );
    this.archive = storedArchive ?? [];

    this.networkListener = await Network.addListener('networkStatusChange', (status: ConnectionStatus) => {
      const wasOnline = this.networkOnline;
      this.networkOnline = status.connected;
      this.notify();

      // PASO 4 del flujo — reconexión automática:
      // transición offline → online dispara la consulta de pendientes y el sync.
      if (!wasOnline && this.networkOnline && !this.simulatedOffline) {
        void this.sync().catch((error) => console.error('Error en sync automático:', error));
      }
    });

    const status = await Network.getStatus();
    this.networkOnline = status.connected;
    this.initialized = true;
    this.notify();

    // Si arranca en línea con pendientes, sincroniza automáticamente.
    if (this.isOnline() && this.records.some((r) => r.syncState === 'pending')) {
      void this.sync().catch((error) => console.error('Error en sync inicial:', error));
    }
  }

  /** Elimina listeners (tests / teardown). */
  async destroy(): Promise<void> {
    if (this.networkListener) {
      await this.networkListener.remove();
      this.networkListener = null;
    }
    this.listeners.clear();
    this.cachedSnapshot = null;
    this.initialized = false;
    this.initPromise = null;
    this.storage = null;
  }

  // ------------------------------------------------------------------ estado

  snapshot(): OfflineSnapshot {
    if (!this.cachedSnapshot) {
      this.cachedSnapshot = {
        initialized: this.initialized,
        records: [...this.records],
        archivedCount: this.archive.length,
        networkOnline: this.networkOnline,
        simulatedOffline: this.simulatedOffline,
        effectiveOnline: this.isOnline(),
        syncing: this.isSyncing,
        lastSync: this.lastSync ? { ...this.lastSync } : null,
        lastSyncError: this.lastSyncError,
      };
    }
    return this.cachedSnapshot;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.cachedSnapshot = null;
    const snap = this.snapshot();
    this.listeners.forEach((listener) => listener(snap));
  }

  /** Red real AND sin simulación de offline. */
  isOnline(): boolean {
    return this.networkOnline && !this.simulatedOffline;
  }

  /** Solo demostración: fuerza el estado "sin conexión" sin tocar la red real. */
  setSimulatedOffline(value: boolean): void {
    this.simulatedOffline = value;
    this.notify();
    if (!value && this.networkOnline) {
      void this.sync().catch((error) => console.error('Error en sync automático:', error));
    }
  }

  /** Solo demostración: activa fallos del adaptador local para ver el estado de error. */
  setDemoFailureEnabled(value: boolean): void {
    demoSyncControls.failAllSends = value;
  }

  /** Permite sustituir el adaptador de demo por uno real cuando exista backend. */
  setSyncAdapter(adapter: SyncAdapter): void {
    this.adapter = adapter;
  }

  // ------------------------------------------------------------------ CRUD

  private async ensureReady(): Promise<void> {
    if (!this.initialized) {
      await this.init();
    }
  }

  private async persist(): Promise<void> {
    if (!this.storage) {
      throw new Error('Storage no inicializado');
    }
    await this.storage.set(RECORDS_KEY, this.records);
    await this.storage.set(ARCHIVE_KEY, this.archive);
  }

  /**
   * Guarda un registro localmente (offline-first):
   * siempre persiste en Ionic Storage con id único y estado 'pending'.
   * Si hay conexión, dispara la sincronización en segundo plano.
   *
   * PASO 2 del flujo (guardado local). Nunca envía directo al "servidor"
   * sin antes persistir: así un fallo de red no pierde el dato.
   */
  async saveRecord(data: Record<string, unknown>): Promise<OfflineRecord> {
    await this.ensureReady();

    const now = new Date().toISOString();
    const record: OfflineRecord = {
      id: createId(),
      data,
      createdAt: now,
      updatedAt: now,
      syncState: 'pending',
      attempts: 0,
    };

    this.records = [...this.records, record];
    await this.persist();
    this.notify();

    if (this.isOnline()) {
      void this.sync().catch((error) => console.error('Error en sync automático:', error));
    }

    return record;
  }

  /** Registros pendientes de sincronización (estado 'pending'). */
  getPendingRecords(): OfflineRecord[] {
    return this.records.filter((record) => record.syncState === 'pending');
  }

  /** Registros que aún no están sincronizados ('pending', 'syncing', 'error'). */
  getUnsyncedRecords(): OfflineRecord[] {
    return this.records.filter((record) => record.syncState !== 'synced');
  }

  /** Actualiza el estado de sincronización de un registro y persiste el cambio. */
  async updateSyncState(id: string, state: SyncState, error?: string): Promise<void> {
    await this.ensureReady();

    let found = false;
    this.records = this.records.map((record) => {
      if (record.id !== id) return record;
      found = true;
      return {
        ...record,
        syncState: state,
        updatedAt: new Date().toISOString(),
        attempts: state === 'syncing' ? record.attempts + 1 : record.attempts,
        syncError: state === 'error' ? (error ?? 'Error desconocido') : undefined,
      };
    });

    if (!found) return;

    await this.persist();
    this.notify();
  }

  /** Mueve los registros sincronizados al archivo (los saca de la lista activa). */
  async archiveSynced(): Promise<number> {
    await this.ensureReady();

    const synced = this.records.filter((record) => record.syncState === 'synced');
    if (synced.length === 0) return 0;

    this.records = this.records.filter((record) => record.syncState !== 'synced');
    this.archive = [...this.archive, ...synced];
    await this.persist();
    this.notify();
    return synced.length;
  }

  /** Elimina un registro de la lista activa (y lo descarta del archivo si está). */
  async deleteRecord(id: string): Promise<void> {
    await this.ensureReady();
    this.records = this.records.filter((record) => record.id !== id);
    this.archive = this.archive.filter((record) => record.id !== id);
    await this.persist();
    this.notify();
  }

  /** Elimina todos los registros archivados. */
  async clearArchive(): Promise<number> {
    await this.ensureReady();
    const count = this.archive.length;
    this.archive = [];
    await this.persist();
    this.notify();
    return count;
  }

  // ------------------------------------------------------------------ sync

  /**
   * PASO 3 del flujo (sincronización).
   *
   * Proceso de sincronización:
   * 1. Un solo proceso a la vez (evita doble envío concurrente).
   * 2. Solo envía registros en 'pending' o 'error' — nunca reenvía 'synced'.
   * 3. Marca cada registro como 'syncing' antes de enviar.
   * 4. Solo marca 'synced' si el envío fue exitoso.
   * 5. Si un envío falla, lo deja en 'error' conservando todos sus datos.
   * 6. Si la conexión se corta a mitad, los registros restantes quedan 'pending'.
   * 7. No archiva: los 'synced' quedan visibles hasta llamar archiveSynced().
   *
   * (Mejora sobre el ejemplo del doc: allí hacía removeItem() tras un break
   * en el catch, borrando pendientes NO enviados — pérdida de datos.)
   */
  async sync(): Promise<SyncResult> {
    const result: SyncResult = { sent: 0, failed: 0, archived: 0, skipped: null };

    if (this.isSyncing) {
      result.skipped = 'already-syncing';
      return result;
    }
    if (!this.isOnline()) {
      result.skipped = 'offline';
      return result;
    }

    // Guard activado de forma síncrona (antes del primer await) para que
    // una segunda llamada concurrente se salte en lugar de reenviar.
    this.isSyncing = true;
    this.lastSyncError = null;
    this.notify();

    try {
      await this.ensureReady();

      // Auto-recuperación: si un intento anterior quedó a mitad ('syncing'),
      // se vuelve a poner en cola (seguro: no hay otro sync en curso por el guard).
      if (this.records.some((record) => record.syncState === 'syncing')) {
        this.records = this.records.map((record) =>
          record.syncState === 'syncing' ? { ...record, syncState: 'pending' as SyncState } : record,
        );
        await this.persist();
        this.notify();
      }

      // Copia de los candidatos: nunca se envía un registro ya 'synced'.
      const toSend = this.records.filter((record) => record.syncState === 'pending' || record.syncState === 'error');

      for (const record of toSend) {
        // Si se perdió la conexión a mitad de proceso, se corta sin perder datos.
        if (!this.isOnline()) {
          result.skipped = 'offline';
          break;
        }

        await this.updateSyncState(record.id, 'syncing');

        try {
          await this.adapter.send(record);
          await this.updateSyncState(record.id, 'synced');
          result.sent += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Error desconocido al sincronizar';
          this.lastSyncError = message;
          await this.updateSyncState(record.id, 'error', message);
          result.failed += 1;
        }
      }

      this.lastSync = {
        at: new Date().toISOString(),
        sent: result.sent,
        failed: result.failed,
        archived: result.archived,
        skipped: result.skipped,
      };
      return result;
    } finally {
      this.isSyncing = false;
      this.notify();
    }
  }
}

/** Instancia única de la aplicación. */
export const offlineService = new OfflineService();
