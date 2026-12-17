import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonMenuButton,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  useIonActionSheet,
  useIonToast,
} from '@ionic/react';
import type { RefresherCustomEvent } from '@ionic/react';
import {
  bookOutline,
  chatbubblesOutline,
  chevronForwardOutline,
  locationOutline,
  notificationsOutline,
  peopleOutline,
  shieldCheckmarkOutline,
  sparklesOutline,
  syncOutline,
  timeOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BottomNav from '../components/BottomNav';
import PinchZoomImage from '../components/PinchZoomImage';
import NetworkIndicator from '../components/detector_red/NetworkIndicator';
import { CLUB, MCP_LINK } from '../data/mock';
import './Home.css';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [presentActionSheet] = useIonActionSheet();
  const [presentToast] = useIonToast();
  const [lastUpdated, setLastUpdated] = useState('Actualizado ahora');

  const copyMcpLink = async () => {
    try {
      await navigator.clipboard.writeText(MCP_LINK);
      void presentToast({
        message: 'Enlace MCP copiado',
        duration: 1500,
        position: 'bottom',
        color: 'success',
      });
    } catch {
      void presentToast({ message: MCP_LINK, duration: 3000, position: 'bottom' });
    }
  };

  const openAssistantActions = () => {
    void presentActionSheet({
      header: 'Asistente IA / MCP',
      subHeader: 'Integración simulada del club',
      buttons: [
        {
          text: 'Copiar enlace MCP',
          handler: () => {
            void copyMcpLink();
          },
        },
        { text: 'Ver integración en Perfil', handler: () => navigate('/profile') },
        { text: 'Cancelar', role: 'cancel' },
      ],
    });
  };

  const handleRefresh = (event: RefresherCustomEvent) => {
    window.setTimeout(() => {
      setLastUpdated('Actualizado hace un momento');
      void event.target.complete();
      void presentToast({ message: 'Club actualizado', duration: 1400, position: 'bottom' });
    }, 2000);
  };

  const showNotifications = () => {
    void presentToast({
      message: 'Tienes 3 notificaciones nuevas',
      duration: 1600,
      position: 'bottom',
    });
  };

  return (
    <IonPage>
      <IonHeader className="app-header">
        <NetworkIndicator />
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Mi club</IonTitle>
          <IonButtons slot="end">
            <div className="header-action">
              <IonButton fill="clear" aria-label="Notificaciones" onClick={showNotifications}>
                <IonIcon slot="icon-only" icon={notificationsOutline} />
              </IonButton>
              <span className="notification-dot">3</span>
            </div>
            <div className="header-action">
              <IonButton fill="clear" aria-label="Ir al perfil" onClick={() => navigate('/profile')}>
                <span className="avatar avatar--green header-avatar">SD</span>
              </IonButton>
            </div>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent
            pullingIcon="chevron-down-circle"
            pullingText="Desliza para recargar"
            refreshingSpinner="crescent"
            refreshingText="Cargando tu club..."
          />
        </IonRefresher>

        <div className="screen">
          <section className="greeting">
            <div>
              <p className="eyebrow">TU COMUNIDAD</p>
              <h1>¡Hola, Samuel!</h1>
              <p className="muted">Esto es lo que pasa en tu club.</p>
            </div>
            <span className="sync-note">
              <IonIcon icon={syncOutline} />
              {lastUpdated}
            </span>
          </section>

          <IonCard className="club-card">
            <PinchZoomImage
              src="/club-cover.svg"
              alt="Cancha de pádel de Padel Social SD"
              className="club-card__cover"
            />
            <IonCardHeader className="club-card__header">
              <div className="club-card__title-row">
                <div>
                  <IonCardTitle>{CLUB.name}</IonCardTitle>
                  <IonCardSubtitle>{CLUB.category}</IonCardSubtitle>
                </div>
                <span className="chip chip--green">Activo</span>
              </div>
            </IonCardHeader>
            <IonCardContent className="club-card__content">
              <div className="club-meta">
                <span>
                  <IonIcon icon={peopleOutline} />
                  {CLUB.members} miembros
                </span>
                <span>
                  <IonIcon icon={shieldCheckmarkOutline} />
                  Código aceptado
                </span>
              </div>
            </IonCardContent>
          </IonCard>

          <section>
            <div className="section-heading">
              <h2>Próxima actividad</h2>
              <button type="button" className="link-button" onClick={() => navigate('/feedback')}>
                Enviar feedback
              </button>
            </div>
            <IonCard button className="activity-card" onClick={() => navigate('/feedback')}>
              <IonCardContent>
                <div className="activity-card__date">
                  <span>SÁB</span>
                  <strong>{CLUB.nextActivity.date}</strong>
                </div>
                <div className="activity-card__body">
                  <h3>{CLUB.nextActivity.title}</h3>
                  <p>
                    <IonIcon icon={timeOutline} />
                    {CLUB.nextActivity.time} · {CLUB.nextActivity.day}
                  </p>
                  <p>
                    <IonIcon icon={locationOutline} />
                    {CLUB.nextActivity.location}
                  </p>
                </div>
                <IonIcon className="activity-card__chevron" icon={chevronForwardOutline} />
              </IonCardContent>
            </IonCard>
          </section>

          <section>
            <div className="section-heading">
              <h2>Accesos principales</h2>
              <span className="hint">Todo tu club, a un toque</span>
            </div>
            <div className="quick-grid">
              <IonCard button className="quick-card" onClick={() => navigate('/book')}>
                <IonCardContent>
                  <span className="quick-card__icon quick-card__icon--navy">
                    <IonIcon icon={bookOutline} />
                  </span>
                  <h3>Libro Vivo</h3>
                  <p>Consulta el código del club.</p>
                </IonCardContent>
              </IonCard>
              <IonCard button className="quick-card" onClick={() => navigate('/feedback')}>
                <IonCardContent>
                  <span className="quick-card__icon quick-card__icon--green">
                    <IonIcon icon={chatbubblesOutline} />
                  </span>
                  <h3>Feedback</h3>
                  <p>Reconoce a tus compañeros.</p>
                </IonCardContent>
              </IonCard>
              <IonCard button className="quick-card" onClick={openAssistantActions}>
                <IonCardContent>
                  <span className="quick-card__icon quick-card__icon--blue">
                    <IonIcon icon={sparklesOutline} />
                  </span>
                  <h3>Asistente IA</h3>
                  <p>Integración MCP del club.</p>
                </IonCardContent>
              </IonCard>
              <IonCard button className="quick-card" onClick={() => navigate('/localizacion')}>
                <IonCardContent>
                  <span className="quick-card__icon quick-card__icon--navy">
                    <IonIcon icon={locationOutline} />
                  </span>
                  <h3>Llegada al club</h3>
                  <p>Tu GPS y la zona de las pistas.</p>
                </IonCardContent>
              </IonCard>
            </div>
          </section>
        </div>
      </IonContent>

      <BottomNav />
    </IonPage>
  );
};

export default Home;
