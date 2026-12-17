/**
 * "Compartir documentos del club" — servicio de demostración SIMULADA.
 *
 * Este módulo NO usa Wi-Fi Direct real: reproduce el flujo completo
 * (descubrimiento → conexión → envío/recepción) con latencias
 * deterministas para poder demostrar la funcionalidad y generar
 * capturas de pantalla sin necesidad de dos dispositivos Android.
 *
 * La implementación nativa futura (WifiP2pManager) sustituirá este
 * adaptador manteniendo la misma interfaz de snapshot.
 */

/** Estados visibles del flujo de transferencia. */
export type SharePhase = 'idle' | 'discovering' | 'found' | 'connecting' | 'connected' | 'sending';

export const SHARE_PHASE_LABELS: Record<SharePhase, string> = {
  idle: 'Sin buscar',
  discovering: 'Buscando…',
  found: 'Dispositivos cerca',
  connecting: 'Conectando…',
  connected: 'Conectado',
  sending: 'Enviando…',
};

/** Rol asumido dentro del grupo P2P tras conectar. */
export type ShareRole = 'Group Owner' | 'Cliente';

/** Modo de transferencia seleccionado por el usuario. */
export type ShareMode = 'send' | 'receive';

/** Dispositivo cercano descubierto (simulado). */
export interface SharePeer {
  deviceName: string;
  deviceAddress: string;
  /** Nivel de señal 0-4 (solo visual). */
  signalLevel: number;
  /** En la simulación, este peer tiende a ser el Group Owner. */
  prefersGroupOwner: boolean;
}

/** Documento recibido por la otra extremidad (simulado). */
export interface ReceivedDocument {
  id: string;
  name: string;
  sizeBytes: number;
  receivedAt: string;
  fromDevice: string;
}

/** Documento enviado en la sesión actual. */
export interface SentDocument {
  name: string;
  sizeBytes: number;
  sentAt: string;
  toDevice: string;
}

export interface ShareSnapshot {
  /** Toggle "Modo demostración" (la simulación solo corre con él activo). */
  demoMode: boolean;
  phase: SharePhase;
  peers: SharePeer[];
  selectedPeer: SharePeer | null;
  connection: { role: ShareRole; groupIp: string } | null;
  mode: ShareMode;
  /** Progreso del envío 0-100. */
  progress: number;
  sent: SentDocument | null;
  received: ReceivedDocument[];
  /** Último error visible (permisos, fallo de conexión…). */
  error: string | null;
}

/** Latencias de la simulación (ajustables en tests). */
export interface ShareDelays {
  discover: number;
  connect: number;
  /** Duración de cada tramo de progreso del envío (4 tramos). */
  sendStep: number;
  receive: number;
}

export interface ShareServiceConfig {
  delays?: Partial<ShareDelays>;
}

/** Documento de prueba que viaja en la demostración (coincide con public/reglamento-club.txt). */
export const TEST_DOCUMENT = {
  name: 'reglamento-club.txt',
  sizeBytes: 1593,
} as const;

const DEFAULT_DELAYS: ShareDelays = {
  discover: 1200,
  connect: 900,
  sendStep: 400,
  receive: 1500,
};

/** Dispositivos ficticios que aparecen en la búsqueda. */
const MOCK_PEERS: SharePeer[] = [
  {
    deviceName: 'Pixel 7 de Luis',
    deviceAddress: 'a8:bb:cc:11:22:33',
    signalLevel: 4,
    prefersGroupOwner: true,
  },
  {
    deviceName: 'Galaxy S23 de Ana',
    deviceAddress: 'd4:ee:ff:44:55:66',
    signalLevel: 3,
    prefersGroupOwner: false,
  },
];

const GROUP_OWNER_IP = '192.168.49.1';

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

type Listener = (snapshot: ShareSnapshot) => void;

export class ShareService {
  private readonly delays: ShareDelays;

  private demoMode = true;
  private phase: SharePhase = 'idle';
  private peers: SharePeer[] = [];
  private selectedPeer: SharePeer | null = null;
  private connection: ShareSnapshot['connection'] = null;
  private mode: ShareMode = 'send';
  private progress = 0;
  private sent: SentDocument | null = null;
  private received: ReceivedDocument[] = [];
  private error: string | null = null;

  private listeners = new Set<Listener>();
  private cachedSnapshot: ShareSnapshot | null = null;

  /** Cancela operaciones en curso (cambio de fase, destroy). */
  private runToken = 0;

  constructor(config: ShareServiceConfig = {}) {
    this.delays = { ...DEFAULT_DELAYS, ...config.delays };
  }

  snapshot(): ShareSnapshot {
    if (!this.cachedSnapshot) {
      this.cachedSnapshot = {
        demoMode: this.demoMode,
        phase: this.phase,
        peers: [...this.peers],
        selectedPeer: this.selectedPeer ? { ...this.selectedPeer } : null,
        connection: this.connection ? { ...this.connection } : null,
        mode: this.mode,
        progress: this.progress,
        sent: this.sent ? { ...this.sent } : null,
        received: [...this.received],
        error: this.error,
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

  /** Cancela timers en curso (tests / desmontaje). */
  destroy(): void {
    this.runToken += 1;
    this.listeners.clear();
    this.cachedSnapshot = null;
  }

  // ------------------------------------------------------------------ controles

  /**
   * Solo demostración: activa o desactiva la simulación.
   * Desactivada, la interfaz indica que Wi-Fi Direct no está disponible.
   */
  setDemoMode(value: boolean): void {
    this.runToken += 1;
    this.demoMode = value;
    this.error = null;
    if (!value) {
      this.resetFlow();
    }
    this.notify();
  }

  setMode(mode: ShareMode): void {
    this.mode = mode;
    this.error = null;
    this.notify();
    if (mode === 'receive' && this.phase === 'connected') {
      void this.listenForDocument();
    }
  }

  private resetFlow(): void {
    this.phase = 'idle';
    this.peers = [];
    this.selectedPeer = null;
    this.connection = null;
    this.progress = 0;
    this.sent = null;
    this.received = [];
  }

  // ------------------------------------------------------------------ flujo

  /** Paso 1: descubrimiento de dispositivos cercanos. */
  async discover(): Promise<void> {
    if (!this.demoMode) {
      this.error = 'Wi-Fi Direct no está disponible en este navegador';
      this.notify();
      return;
    }
    if (this.phase === 'discovering' || this.phase === 'connecting' || this.phase === 'sending') return;

    const token = ++this.runToken;
    this.phase = 'discovering';
    this.peers = [];
    this.selectedPeer = null;
    this.error = null;
    this.notify();

    await delay(this.delays.discover);
    if (token !== this.runToken) return;

    this.peers = MOCK_PEERS.map((peer) => ({ ...peer }));
    this.phase = 'found';
    this.notify();
  }

  /** Selecciona un dispositivo de la lista descubierta. */
  selectPeer(deviceAddress: string): void {
    if (this.phase !== 'found' && this.phase !== 'connecting') return;
    const peer = this.peers.find((item) => item.deviceAddress === deviceAddress);
    if (!peer) return;
    this.selectedPeer = { ...peer };
    this.error = null;
    this.notify();
  }

  /** Paso 2: establece la conexión P2P con el dispositivo seleccionado. */
  async connect(): Promise<void> {
    if (!this.demoMode || !this.selectedPeer || this.phase !== 'found') return;

    const token = ++this.runToken;
    this.phase = 'connecting';
    this.error = null;
    this.notify();

    await delay(this.delays.connect);
    if (token !== this.runToken) return;

    const peer = this.selectedPeer;
    // Nuestro rol es el inverso del tendencia-a-GO del peer seleccionado.
    const role: ShareRole = peer.prefersGroupOwner ? 'Cliente' : 'Group Owner';
    this.connection = { role, groupIp: GROUP_OWNER_IP };
    this.phase = 'connected';
    this.notify();

    if (this.mode === 'receive') {
      void this.listenForDocument();
    }
  }

  /** Desconexión: cierra el grupo y vuelve a la lista de dispositivos. */
  disconnect(): void {
    this.runToken += 1;
    this.connection = null;
    this.selectedPeer = null;
    this.progress = 0;
    this.sent = null;
    this.phase = this.peers.length > 0 ? 'found' : 'idle';
    this.error = null;
    this.notify();
  }

  /** Paso 3a: envía el reglamento del club; devuelve el resultado o null si se abortó. */
  async sendDocument(): Promise<SentDocument | null> {
    if (!this.demoMode || this.phase !== 'connected' || !this.selectedPeer) return null;

    const token = ++this.runToken;
    const peerName = this.selectedPeer.deviceName;
    this.phase = 'sending';
    this.progress = 0;
    this.sent = null;
    this.error = null;
    this.notify();

    for (const step of [25, 50, 75, 100]) {
      await delay(this.delays.sendStep);
      if (token !== this.runToken) return null;
      this.progress = step;
      this.notify();
    }

    const sentDoc: SentDocument = {
      name: TEST_DOCUMENT.name,
      sizeBytes: TEST_DOCUMENT.sizeBytes,
      sentAt: new Date().toISOString(),
      toDevice: peerName,
    };
    this.sent = sentDoc;
    this.phase = 'connected';
    this.notify();
    return sentDoc;
  }

  /** Paso 3b: simula la recepción del documento desde la otra extremidad. */
  private async listenForDocument(): Promise<void> {
    if (!this.demoMode || this.phase !== 'connected' || !this.selectedPeer) return;

    const token = ++this.runToken;
    this.error = null;
    this.notify();

    await delay(this.delays.receive);
    if (token !== this.runToken || this.mode !== 'receive' || this.phase !== 'connected') return;

    // Idempotente: no duplica el documento si ya llegó.
    if (this.received.some((doc) => doc.name === TEST_DOCUMENT.name)) return;

    this.received = [
      {
        id: createId(),
        name: TEST_DOCUMENT.name,
        sizeBytes: TEST_DOCUMENT.sizeBytes,
        receivedAt: new Date().toISOString(),
        fromDevice: this.selectedPeer.deviceName,
      },
      ...this.received,
    ];
    this.notify();
  }

  /** Limpia la bandeja de documentos recibidos (solo demostración). */
  clearReceived(): void {
    this.received = [];
    this.notify();
  }
}

/** Instancia única de la aplicación. */
export const shareService = new ShareService();
