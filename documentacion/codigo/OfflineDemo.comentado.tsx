/**
 * ============================================================================
 *  OFFLINEDEMO — Pantalla de demostración del modo offline
 * ============================================================================
 *
 *  Qué demuestra:
 *  1) Guardar sin conexión → toast amigable + estado "Pendiente" (IMAGEN 1).
 *  2) Navegación desde el menú lateral "Modo Offline" (IMAGEN 3).
 *  3) Reconexión → sincronización automática → "Sincronizado" (IMAGEN 2).
 *
 *  Controles de demo (no existen en la app real):
 *  - "Simular sin conexión": fuerza effectiveOnline=false sin tocar la red.
 *  - "Simular fallo de envío": hace fallar el adaptador local para ver 'error'.
 *
 *  El componente no persiste nada por sí mismo: delega 100% en useOffline()
 *  → offlineService → @ionic/storage.
 * ============================================================================
 */
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonMenuButton,
  IonPage,
  IonTitle,
  IonToggle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import {
  alertCircleOutline,
  archiveOutline,
  cloudDoneOutline,
  cloudOfflineOutline,
  informationCircleOutline,
  saveOutline,
  syncOutline,
  trashOutline,
} from 'ionicons/icons';
import { useState } from 'react';

import BottomNav from '../components/BottomNav';
import NetworkIndicator from '../components/detector_red/NetworkIndicator';

import type { SyncState } from './offline.service';
import { SYNC_STATE_LABELS } from './offline.service';
import { useOffline } from './useOffline';
import './OfflineDemo.css';

/** Mensaje requerido al guardar sin conexión. */
const OFFLINE_MESSAGE = 'Estás sin conexión, tus datos se guardarán localmente';

const STATE_ORDER: SyncState[] = ['pending', 'syncing', 'synced', 'error'];

const STATE_CLASS: Record<SyncState, string> = {
  pending: 'status-chip--pending',
  syncing: 'status-chip--syncing',
  synced: 'status-chip--synced',
  error: 'status-chip--error',
};

const OfflineDemo: React.FC = () => {
  const [presentToast] = useIonToast();
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [demoFailure, setDemoFailure] = useState(false);

  const {
    records,
    archivedCount,
    effectiveOnline,
    networkOnline,
    syncing,
    lastSync,
    lastSyncError,
    saveRecord,
    syncNow,
    archiveSynced,
    clearArchive,
    deleteRecord,
    setSimulatedOffline: applySimulatedOffline,
    setDemoFailureEnabled,
  } = useOffline();

  const counts = STATE_ORDER.reduce<Record<SyncState, number>>(
    (acc, state) => ({ ...acc, [state]: records.filter((record) => record.syncState === state).length }),
    { pending: 0, syncing: 0, synced: 0, error: 0 },
  );

  const sortedRecords = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const handleSave = async () => {
    const value = text.trim();
    if (!value || saving) return;

    setSaving(true);
    try {
      // PASO 2 — offline-first: SIEMPRE se persiste localmente con id único
      // y estado 'pending' (incluso si estamos online: ante un fallo de red
      // posterior, el dato no se pierde).
      await saveRecord({ text: value });
      setText('');

      // Mensaje amigable diferenciado según la conectividad EFECTIVA
      // (red real AND sin simulación de offline).
      if (!effectiveOnline) {
        // Toast requerido por la especificación:
        await presentToast({
          message: OFFLINE_MESSAGE,
          duration: 3200,
          position: 'bottom',
          color: 'warning',
        });
      } else {
        await presentToast({
          message: 'Registro guardado localmente. Sincronizando…',
          duration: 2000,
          position: 'bottom',
          color: 'success',
        });
      }
    } catch (error) {
      console.error('Error al guardar el registro:', error);
      await presentToast({
        message: 'No se pudo guardar el registro localmente',
        duration: 2500,
        position: 'bottom',
        color: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async () => {
    try {
      // PASO 3 — fuerza la sincronización de la cola (solo si hay conexión).
      const result = await syncNow();

      if (result.skipped === 'offline') {
        await presentToast({
          message: 'Sin conexión: los registros siguen guardados localmente',
          duration: 2500,
          position: 'bottom',
          color: 'warning',
        });
        return;
      }
      if (result.skipped === 'already-syncing') {
        await presentToast({
          message: 'Ya hay una sincronización en curso',
          duration: 2000,
          position: 'bottom',
          color: 'medium',
        });
        return;
      }
      if (result.failed > 0) {
        await presentToast({
          message: `Sincronizados: ${result.sent} · Con error: ${result.failed} (los datos se conservan)`,
          duration: 3000,
          position: 'bottom',
          color: 'danger',
        });
        return;
      }
      await presentToast({
        message: `Sincronización completada: ${result.sent} registro(s)`,
        duration: 2500,
        position: 'bottom',
        color: 'success',
      });
    } catch (error) {
      console.error('Error durante la sincronización:', error);
      await presentToast({
        message: 'Error inesperado durante la sincronización',
        duration: 2500,
        position: 'bottom',
        color: 'danger',
      });
    }
  };

  const handleArchive = async () => {
    const count = await archiveSynced();
    await presentToast({
      message: `${count} registro(s) sincronizado(s) archivado(s)`,
      duration: 2000,
      position: 'bottom',
      color: 'success',
    });
  };

  const handleClearArchive = async () => {
    const count = await clearArchive();
    await presentToast({
      message: `${count} registro(s) eliminado(s) del archivo`,
      duration: 2000,
      position: 'bottom',
      color: 'medium',
    });
  };

  const handleToggleOffline = (checked: boolean) => {
    setSimulatedOffline(checked);
    applySimulatedOffline(checked);
  };

  const handleToggleFailure = (checked: boolean) => {
    setDemoFailure(checked);
    setDemoFailureEnabled(checked);
  };

  return (
    <IonPage>
      <IonHeader className="app-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Modo Offline</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <NetworkIndicator />

        <div className="screen">
          <section className="offline-hero">
            <p className="eyebrow">DEMOSTRACIÓN OFFLINE-FIRST</p>
            <h1>Guarda sin conexión</h1>
            <p className="muted">
              Los registros se persisten en Ionic Storage con un id único y el estado <strong>pendiente</strong>. Al
              recuperar la conexión se sincronizan automáticamente.
            </p>
          </section>

          <IonCard className="offline-note">
            <IonCardContent>
              <span className="offline-note__icon">
                <IonIcon icon={informationCircleOutline} />
              </span>
              <div>
                <h3>Demostración local, sin backend</h3>
                <p>
                  Este proyecto no tiene API conectada: la &ldquo;sincronización&rdquo; usa un adaptador local simulado.
                  No se envía nada a un servidor real.
                </p>
              </div>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Nuevo registro</h2>
            <span className="hint">{effectiveOnline ? 'En línea' : 'Sin conexión'}</span>
          </div>

          <IonCard>
            <IonCardContent className="offline-form">
              <IonInput
                className="offline-form__input"
                label="Dato a registrar"
                labelPlacement="stacked"
                fill="outline"
                placeholder="Ej: Asistencia al entrenamiento del viernes"
                value={text}
                onIonInput={(event) => setText(event.detail.value ?? '')}
                maxlength={140}
                counter
              />
              <IonButton
                expand="block"
                className="btn-primary"
                onClick={() => void handleSave()}
                disabled={!text.trim() || saving}
              >
                <IonIcon slot="start" icon={saveOutline} />
                {saving ? 'Guardando…' : 'Guardar registro'}
              </IonButton>
              <p className="offline-form__hint">
                Se guarda siempre en local; si estás sin conexión verás el aviso correspondiente.
              </p>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Estado de sincronización</h2>
            <span className="hint">{syncing ? 'Sincronizando…' : 'En espera'}</span>
          </div>

          <div className="status-summary">
            {STATE_ORDER.map((state) => (
              <span key={state} className={`status-chip ${STATE_CLASS[state]}`}>
                {SYNC_STATE_LABELS[state]} · {counts[state]}
              </span>
            ))}
          </div>

          {lastSync && (
            <p className="sync-meta">
              Último intento: {new Date(lastSync.at).toLocaleTimeString()} — enviados {lastSync.sent}, errores{' '}
              {lastSync.failed}
              {lastSyncError ? ` · ${lastSyncError}` : ''}
            </p>
          )}

          <div className="offline-actions">
            <IonButton
              expand="block"
              className="btn-primary"
              onClick={() => void handleSync()}
              disabled={!effectiveOnline || syncing || counts.pending + counts.error === 0}
            >
              <IonIcon slot="start" icon={syncOutline} />
              {syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
            </IonButton>

            <div className="offline-actions__row">
              <IonButton
                expand="block"
                fill="outline"
                className="btn-outline"
                onClick={() => void handleArchive()}
                disabled={counts.synced === 0}
              >
                <IonIcon slot="start" icon={archiveOutline} />
                Archivar ({counts.synced})
              </IonButton>
              <IonButton
                expand="block"
                fill="outline"
                className="btn-outline"
                onClick={() => void handleClearArchive()}
                disabled={archivedCount === 0}
              >
                <IonIcon slot="start" icon={trashOutline} />
                Vaciar archivo ({archivedCount})
              </IonButton>
            </div>
          </div>

          <div className="section-heading">
            <h2>Registros locales</h2>
            <span className="hint">{records.length} en lista activa</span>
          </div>

          <div className="record-list">
            {sortedRecords.length === 0 && (
              <div className="empty-state">Todavía no hay registros. Guarda uno para verlo aquí.</div>
            )}

            {sortedRecords.map((record) => {
              const state = record.syncState;
              return (
                <article key={record.id} className={`record-card record-card--${state}`}>
                  <div className="record-card__top">
                    <span className={`status-chip ${STATE_CLASS[state]}`}>{SYNC_STATE_LABELS[state]}</span>
                    <button
                      type="button"
                      className="record-card__delete"
                      onClick={() => void deleteRecord(record.id)}
                      aria-label="Eliminar registro"
                    >
                      <IonIcon icon={trashOutline} />
                    </button>
                  </div>

                  <p className="record-card__text">{String(record.data.text ?? '')}</p>

                  <div className="record-card__meta">
                    <span className="record-card__id">#{record.id.slice(0, 8)}</span>
                    <span>{new Date(record.createdAt).toLocaleString()}</span>
                    <span>{record.attempts} intento(s)</span>
                  </div>

                  {state === 'error' && record.syncError && (
                    <p className="record-card__error">
                      <IonIcon icon={alertCircleOutline} /> {record.syncError}
                    </p>
                  )}

                  {state === 'synced' && (
                    <p className="record-card__ok">
                      <IonIcon icon={cloudDoneOutline} /> Enviado correctamente (demo local)
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <div className="section-heading">
            <h2>Controles de demostración</h2>
            <span className="hint">solo para pruebas</span>
          </div>

          <IonCard className="demo-controls">
            <IonCardContent>
              <div className="demo-controls__row">
                <div>
                  <strong>Simular sin conexión</strong>
                  <p className="muted">Fuerza el modo offline sin tocar la red real del dispositivo.</p>
                </div>
                <IonToggle
                  checked={simulatedOffline}
                  onIonChange={(event) => handleToggleOffline(event.detail.checked)}
                  aria-label="Simular sin conexión"
                />
              </div>

              <div className="demo-controls__row">
                <div>
                  <strong>Simular fallo de envío</strong>
                  <p className="muted">El adaptador local falla para mostrar el estado de error.</p>
                </div>
                <IonToggle
                  checked={demoFailure}
                  onIonChange={(event) => handleToggleFailure(event.detail.checked)}
                  aria-label="Simular fallo de envío"
                />
              </div>

              <div className="demo-controls__status">
                <IonIcon icon={networkOnline ? cloudDoneOutline : cloudOfflineOutline} />
                <span>
                  Red real: {networkOnline ? 'conectada' : 'desconectada'} · Efectiva:{' '}
                  {effectiveOnline ? 'en línea' : 'sin conexión'}
                </span>
              </div>
            </IonCardContent>
          </IonCard>
        </div>
      </IonContent>

      <BottomNav />
    </IonPage>
  );
};

export default OfflineDemo;
