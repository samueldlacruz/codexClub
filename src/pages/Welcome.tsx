import { Network } from '@capacitor/network';
import { IonButton, IonContent, IonIcon, IonPage, useIonAlert } from '@ionic/react';
import { arrowForwardOutline, chatbubblesOutline, peopleOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BrandLogo from '../components/BrandLogo';
import './Welcome.css';

const Welcome: React.FC = () => {
  const navigate = useNavigate();
  const [presentAlert] = useIonAlert();
  const [messageConection, setMessageConnection] = useState('');

  const showInvitationHelp = () => {
    presentAlert({
      header: 'Tengo una invitación',
      message:
        'Pide a un miembro de Padel Social SD que comparta contigo el enlace de invitación del club. En este mockup la invitación es simulada.',
      buttons: ['Entendido'],
    });
  };



  useEffect(() => {
    const checkNetworkStatus = async () => {
      const estado = await Network.getStatus();
      if (estado.connected) {
        setMessageConnection('✅ Conexión establecida');
      } else {
        setMessageConnection('❌ Sin conexión a internet');
      }
    };

    checkNetworkStatus();

    const networkListener = Network.addListener('networkStatusChange', (status) => {
      if (status.connected) {
        setMessageConnection('✅ Conexión establecida');
      } else {
        setMessageConnection('❌ Sin conexión a internet');
      }
    });

    return () => {
      networkListener.remove();
    };
  }, []);

  return (
    <IonPage>
      <IonContent fullscreen className="welcome-content">
        <div className="welcome">
          <div className="welcome__glow welcome__glow--green" />
          <div className="welcome__glow welcome__glow--blue" />
          <div className="welcome__inner">
            <header className="welcome__hero">
              <BrandLogo variant="light" size="lg" />
              <p className="welcome__eyebrow">El gemelo digital de tu club</p>
              <h1>
                Tu club, sus reglas,
                <br />
                <span>su comunidad.</span>
              </h1>
              <p className="welcome__connection">
                {messageConection}
              </p>
              <p className="welcome__lead">
                Las reglas unen a tu comunidad. CodexClub reúne el código de convivencia, el feedback entre miembros y
                la integración con tu asistente IA en un solo lugar.
              </p>
              <div className="welcome__features">
                <span>
                  <IonIcon icon={peopleOutline} />
                  Comunidad
                </span>
                <span>
                  <IonIcon icon={shieldCheckmarkOutline} />
                  Reglas claras
                </span>
                <span>
                  <IonIcon icon={chatbubblesOutline} />
                  Feedback honesto
                </span>
              </div>
            </header>

            <section className="welcome__panel">
              <h2>Las reglas unen a tu comunidad</h2>
              <p>
                Un espacio para consultar el reglamento del club, reconocer a tus compañeros y mantener la convivencia
                al día.
              </p>
              <div className="welcome__actions">
                <IonButton expand="block" className="btn-primary" onClick={() => navigate('/home')}>
                  Iniciar sesión
                  <IonIcon slot="end" icon={arrowForwardOutline} />
                </IonButton>
                <IonButton expand="block" fill="outline" className="btn-outline" onClick={() => navigate('/home')}>
                  Crear cuenta
                </IonButton>
              </div>
              <button type="button" className="welcome__link" onClick={showInvitationHelp}>
                Tengo una invitación
              </button>
            </section>

            <p className="welcome__footer">CodexClub · Mockup interactivo</p>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Welcome;
