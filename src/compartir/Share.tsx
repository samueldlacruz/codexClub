import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonMenuButton,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToggle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  documentTextOutline,
  hourglassOutline,
  linkOutline,
  peopleOutline,
  searchOutline,
  sendOutline,
  wifiOutline,
} from 'ionicons/icons';
import { useEffect, useRef } from 'react';

import BottomNav from '../components/BottomNav';
import NetworkIndicator from '../components/detector_red/NetworkIndicator';

import { SHARE_PHASE_LABELS, TEST_DOCUMENT } from './share.service';
import { useShare } from './useShare';
import './Share.css';

const formatSize = (bytes: number): string => `${(bytes / 1024).toFixed(1)} kB`;

const formatTime = (iso: string): string =>
  new Date(iso).toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const initials = (name: string): string =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();

const Share: React.FC = () => {
  const [presentToast] = useIonToast();
  const {
    demoMode,
    phase,
    peers,
    selectedPeer,
    connection,
    mode,
    progress,
    sent,
    received,
    error,
    setDemoMode,
    discover,
    selectPeer,
    connect,
    disconnect,
    sendDocument,
    setMode,
  } = useShare();

  const lastReceivedIdRef = useRef<string | null>(null);

  // Aviso cuando llega un documento nuevo a la bandeja (solo efectos externos).
  useEffect(() => {
    const latest = received[0];
    if (latest && latest.id !== lastReceivedIdRef.current) {
      lastReceivedIdRef.current = latest.id;
      void presentToast({
        message: `${latest.name} recibido desde ${latest.fromDevice}`,
        duration: 3000,
        position: 'bottom',
        color: 'success',
      });
    }
  }, [received, presentToast]);

  const busy = phase === 'discovering' || phase === 'connecting' || phase === 'sending';

  const handleDiscover = () => {
    void discover();
  };

  const handleConnect = () => {
    void connect();
  };

  const handleSend = async () => {
    const target = selectedPeer?.deviceName ?? 'el dispositivo';
    const result = await sendDocument();
    if (result) {
      await presentToast({
        message: `Documento enviado a ${target}`,
        duration: 2600,
        position: 'bottom',
        color: 'success',
      });
    }
  };

  return (
    <IonPage>
      <IonHeader className="app-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Compartir documentos</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <NetworkIndicator />

        <div className="screen">
          <section className="share-hero">
            <p className="eyebrow">COMPARTIR DOCUMENTOS DEL CLUB</p>
            <h1>Transferencia directa sin Internet</h1>
            <p className="muted">
              Envía el reglamento o la información de eventos a otro teléfono Android cercano mediante{' '}
              <strong>Wi-Fi Direct</strong>: sin router, sin datos móviles y sin servicios en la nube.
            </p>
          </section>

          <IonCard className="share-note">
            <IonCardContent>
              <span className="share-note__icon">
                <IonIcon icon={wifiOutline} />
              </span>
              <div>
                <h3>Conexión entre dispositivos cercanos</h3>
                <p>
                  Dos teléfonos se agrupan en una red P2P temporal para intercambiar documentos por sockets locales.
                </p>
              </div>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Requisitos del dispositivo</h2>
            <span className="hint">{demoMode ? 'Todo listo' : 'No disponible'}</span>
          </div>

          <div className="share-requirements">
            {[
              { label: 'Wi-Fi activado', ready: demoMode },
              { label: 'Permisos de dispositivos cercanos', ready: demoMode },
              { label: 'Servicios de ubicación', ready: demoMode },
            ].map((req) => (
              <div key={req.label} className="share-requirements__row">
                <span>{req.label}</span>
                <span className={`chip ${req.ready ? 'chip--green' : 'chip--warning'}`}>
                  {req.ready ? 'Listo' : 'Requiere Android'}
                </span>
              </div>
            ))}
          </div>

          <div className="section-heading">
            <h2>Dispositivos cercanos</h2>
            <span className="hint">{SHARE_PHASE_LABELS[phase]}</span>
          </div>

          <IonCard>
            <IonCardContent className="share-discovery">
              {error && (
                <div className="share-error" role="alert">
                  <IonIcon icon={alertCircleOutline} />
                  {error}
                </div>
              )}

              {phase === 'idle' && (
                <div className="empty-state">Pulsa «Buscar dispositivos» para encontrar teléfonos cercanos.</div>
              )}

              {phase === 'discovering' && (
                <div className="share-searching">
                  <IonIcon icon={searchOutline} />
                  Buscando dispositivos con Wi-Fi Direct…
                </div>
              )}

              {(phase === 'found' || phase === 'connecting' || phase === 'connected' || phase === 'sending') && (
                <div className="peer-list">
                  {peers.map((peer) => {
                    const isSelected = selectedPeer?.deviceAddress === peer.deviceAddress;
                    return (
                      <button
                        key={peer.deviceAddress}
                        type="button"
                        className={`peer-card${isSelected ? ' peer-card--selected' : ''}`}
                        aria-pressed={isSelected}
                        disabled={phase !== 'found'}
                        onClick={() => selectPeer(peer.deviceAddress)}
                      >
                        <span className="avatar avatar--md avatar--blue">{initials(peer.deviceName)}</span>
                        <span className="peer-card__info">
                          <strong>{peer.deviceName}</strong>
                          <small>
                            {peer.deviceAddress} · señal {peer.signalLevel}/4
                          </small>
                        </span>
                        {isSelected && <IonIcon icon={checkmarkCircleOutline} className="peer-card__check" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {!connection && (
                <IonButton
                  expand="block"
                  className="btn-primary share-search-btn"
                  onClick={handleDiscover}
                  disabled={busy}
                >
                  <IonIcon slot="start" icon={searchOutline} />
                  {phase === 'discovering' ? 'Buscando…' : 'Buscar dispositivos'}
                </IonButton>
              )}

              {selectedPeer && phase === 'found' && (
                <IonButton expand="block" className="btn-outline" fill="outline" onClick={handleConnect}>
                  <IonIcon slot="start" icon={linkOutline} />
                  Conectar
                </IonButton>
              )}

              {phase === 'connecting' && <div className="share-connecting">Estableciendo grupo P2P…</div>}
            </IonCardContent>
          </IonCard>

          {connection && (
            <>
              <div className="section-heading">
                <h2>Conexión establecida</h2>
                <span className="hint">{selectedPeer?.deviceName}</span>
              </div>

              <IonCard className="connection-card">
                <IonCardContent>
                  <div className="connection-card__top">
                    <span className="chip chip--green">Conectado · {connection.role}</span>
                    <span className="chip chip--navy">{connection.groupIp}</span>
                  </div>
                  <p className="connection-card__meta">
                    Grupo P2P temporal con {selectedPeer?.deviceName} — el documento viaja por sockets locales.
                  </p>
                  <IonButton expand="block" className="btn-outline" fill="outline" onClick={disconnect}>
                    Desconectar
                  </IonButton>
                </IonCardContent>
              </IonCard>

              <div className="section-heading">
                <h2>Transferencia</h2>
                <span className="hint">documento del club</span>
              </div>

              <IonSegment
                value={mode}
                mode="md"
                className="share-segment"
                onIonChange={(event) => setMode(event.detail.value as 'send' | 'receive')}
              >
                <IonSegmentButton value="send">
                  <IonIcon icon={sendOutline} />
                  <IonLabel>Enviar</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="receive">
                  <IonIcon icon={documentTextOutline} />
                  <IonLabel>Recibir</IonLabel>
                </IonSegmentButton>
              </IonSegment>

              {mode === 'send' && (
                <IonCard>
                  <IonCardContent className="share-transfer">
                    <div className="doc-card">
                      <span className="icon-tile icon-tile--green">
                        <IonIcon icon={documentTextOutline} />
                      </span>
                      <div className="doc-card__info">
                        <strong>{TEST_DOCUMENT.name}</strong>
                        <small>{formatSize(TEST_DOCUMENT.sizeBytes)} · reglamento del club</small>
                      </div>
                    </div>

                    {phase === 'sending' && (
                      <div
                        className="progress"
                        role="progressbar"
                        aria-label="Progreso de envío"
                        aria-valuenow={progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div className="progress__bar" style={{ width: `${progress}%` }} />
                      </div>
                    )}

                    {sent && (
                      <p className="share-sent">
                        <IonIcon icon={checkmarkCircleOutline} /> Enviado a {sent.toDevice} ·{' '}
                        {formatSize(sent.sizeBytes)} · {formatTime(sent.sentAt)}
                      </p>
                    )}

                    <IonButton
                      expand="block"
                      className="btn-primary"
                      onClick={() => void handleSend()}
                      disabled={phase !== 'connected'}
                    >
                      <IonIcon slot="start" icon={sendOutline} />
                      {phase === 'sending' ? `Enviando… ${progress}%` : 'Enviar reglamento'}
                    </IonButton>
                  </IonCardContent>
                </IonCard>
              )}

              {mode === 'receive' && (
                <IonCard>
                  <IonCardContent className="share-transfer">
                    {received.length === 0 ? (
                      <div className="share-listening">
                        <IonIcon icon={hourglassOutline} />
                        <div>
                          <strong>Escuchando documentos entrantes…</strong>
                          <p className="muted">Mantén la conexión activa en ambos teléfonos.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="received-list">
                        {received.map((doc) => (
                          <article key={doc.id} className="doc-card doc-card--received">
                            <span className="icon-tile icon-tile--green">
                              <IonIcon icon={documentTextOutline} />
                            </span>
                            <div className="doc-card__info">
                              <strong>{doc.name}</strong>
                              <small>
                                {formatSize(doc.sizeBytes)} · {formatTime(doc.receivedAt)} · de {doc.fromDevice}
                              </small>
                            </div>
                            <a className="link-button" href={`/${doc.name}`} target="_blank" rel="noreferrer">
                              Abrir
                            </a>
                          </article>
                        ))}
                      </div>
                    )}
                  </IonCardContent>
                </IonCard>
              )}
            </>
          )}

          <div className="section-heading">
            <h2>Controles de demostración</h2>
            <span className="hint">solo para pruebas</span>
          </div>

          <IonCard className="share-demo">
            <IonCardContent>
              <div className="share-demo__row">
                <div>
                  <strong>Modo demostración</strong>
                  <p className="muted">
                    Simula la transferencia sin Wi-Fi Direct real (el navegador no dispone de estas API).
                  </p>
                </div>
                <IonToggle
                  checked={demoMode}
                  onIonChange={(event) => setDemoMode(event.detail.checked)}
                  aria-label="Modo demostración"
                />
              </div>

              <div className="share-demo__status">
                <IonIcon icon={demoMode ? peopleOutline : alertCircleOutline} />
                <span>
                  {demoMode
                    ? 'Simulación local activa · sin radio Wi-Fi Direct real'
                    : 'Wi-Fi Direct no disponible en este navegador'}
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

export default Share;
