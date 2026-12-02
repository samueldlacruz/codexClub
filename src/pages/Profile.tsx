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
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonMenuButton,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import {
  checkmarkCircleOutline,
  copyOutline,
  linkOutline,
  peopleOutline,
  shieldCheckmarkOutline,
  sparklesOutline,
  tennisballOutline,
  timeOutline,
  trashOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BottomNav from '../components/BottomNav';
import { CLUB, MCP_LINK, MCP_LINK_LABEL, RECENT_ACTIVITIES } from '../data/mock';
import type { Activity } from '../data/mock';
import './Profile.css';

const activityIcon = (type: string) => {
  if (type === 'Asistencia') {
    return checkmarkCircleOutline;
  }
  if (type === 'Clínica') {
    return tennisballOutline;
  }
  return peopleOutline;
};

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();
  const [activities, setActivities] = useState<Activity[]>(() => [...RECENT_ACTIVITIES]);

  const totalActivities = 12 + activities.length;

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

  const deleteActivity = (id: string) => {
    setActivities((current) => current.filter((activity) => activity.id !== id));
    void presentToast({
      message: 'Actividad eliminada del historial',
      duration: 1600,
      position: 'bottom',
    });
  };

  const handleSwipeDelete = (id: string, event: CustomEvent) => {
    const sliding = (event.currentTarget as HTMLElement).closest('ion-item-sliding') as
      (HTMLElement & { close: () => Promise<void> }) | null;
    void sliding?.close();
    deleteActivity(id);
  };

  const confirmLogout = () => {
    presentAlert({
      header: 'Cerrar sesión',
      message: '¿Seguro que quieres salir de tu cuenta?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Cerrar sesión',
          role: 'destructive',
          handler: () => {
            navigate('/welcome');
          },
        },
      ],
    });
  };

  return (
    <IonPage>
      <IonHeader className="app-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Mi perfil</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <div className="screen">
          <section className="profile-hero">
            <div className="profile-hero__identity">
              <span className="avatar avatar--green profile-hero__avatar">SD</span>
              <div>
                <h1>Samuel de la Cruz</h1>
                <p>Miembro desde 2025 · Padel Social SD</p>
              </div>
            </div>
            <div className="profile-stats">
              <div>
                <strong>12</strong>
                <span>Asistencias</span>
              </div>
              <div>
                <strong>8</strong>
                <span>Feedback</span>
              </div>
              <div>
                <strong>{totalActivities}</strong>
                <span>Actividades</span>
              </div>
            </div>
          </section>

          <IonCard className="membership-card">
            <IonCardContent>
              <span className="membership-card__icon">
                <IonIcon icon={shieldCheckmarkOutline} />
              </span>
              <div className="membership-card__body">
                <h3>{CLUB.name}</h3>
                <p>Miembro activo · Código aceptado</p>
              </div>
              <span className="chip chip--green">Activo</span>
            </IonCardContent>
          </IonCard>

          <IonCard className="mcp-card">
            <IonCardHeader>
              <div className="mcp-card__heading">
                <span className="mcp-card__icon">
                  <IonIcon icon={sparklesOutline} />
                </span>
                <div>
                  <IonCardTitle>Asistente IA / MCP</IonCardTitle>
                  <IonCardSubtitle>Conecta tu asistente al contexto del club</IonCardSubtitle>
                </div>
              </div>
            </IonCardHeader>
            <IonCardContent>
              <button type="button" className="mcp-link" onClick={copyMcpLink}>
                <IonIcon icon={linkOutline} />
                <code>{MCP_LINK_LABEL}</code>
                <IonIcon icon={copyOutline} />
              </button>
              <IonButton expand="block" className="btn-primary" onClick={copyMcpLink}>
                <IonIcon slot="start" icon={copyOutline} />
                Copiar enlace MCP
              </IonButton>
              <p className="mcp-card__hint">Integración simulada para este mockup.</p>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Historial reciente</h2>
            <span className="hint">Desliza para eliminar</span>
          </div>

          <IonCard className="history-card">
            <IonList lines="none" className="history-list">
              {activities.map((activity) => (
                <IonItemSliding key={activity.id} className="history-sliding">
                  <IonItem lines="none" className="history-item">
                    <span slot="start" className={`history-item__icon history-item__icon--${activity.tone}`}>
                      <IonIcon icon={activityIcon(activity.type)} />
                    </span>
                    <IonLabel>
                      <h3>{activity.title}</h3>
                      <p>
                        {activity.date} · {activity.meta}
                      </p>
                    </IonLabel>
                    <span slot="end" className={`chip chip--${activity.tone}`}>
                      {activity.type}
                    </span>
                  </IonItem>
                  <IonItemOptions side="end" onIonSwipe={(event) => handleSwipeDelete(activity.id, event)}>
                    <IonItemOption color="danger" expandable onClick={() => deleteActivity(activity.id)}>
                      <IonIcon slot="start" icon={trashOutline} />
                      Eliminar
                    </IonItemOption>
                  </IonItemOptions>
                </IonItemSliding>
              ))}
              {activities.length === 0 && (
                <div className="empty-state history-empty">
                  <IonIcon icon={timeOutline} />
                  No hay actividades recientes.
                </div>
              )}
            </IonList>
          </IonCard>

          <button type="button" className="profile-logout" onClick={confirmLogout}>
            Cerrar sesión
          </button>
        </div>
      </IonContent>

      <BottomNav />
    </IonPage>
  );
};

export default Profile;
