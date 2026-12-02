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
  IonLabel,
  IonList,
  IonMenuButton,
  IonPage,
  IonProgressBar,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import {
  checkmarkCircle,
  checkmarkCircleOutline,
  chevronForwardOutline,
  documentTextOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { useState } from 'react';

import BottomNav from '../components/BottomNav';
import { RULES } from '../data/mock';
import './Book.css';

const Book: React.FC = () => {
  const [presentToast] = useIonToast();
  const [activeRuleId, setActiveRuleId] = useState(4);
  const [accepted, setAccepted] = useState(false);

  const activeRule = RULES.find((rule) => rule.id === activeRuleId) ?? RULES[3];
  const progress = accepted ? 100 : Math.round((activeRuleId / RULES.length) * 100);
  const ruleLabel = String(activeRule.id).padStart(2, '0');

  const acceptCode = () => {
    setAccepted(true);
    void presentToast({
      message: 'Has aceptado el Código de convivencia',
      duration: 2000,
      position: 'bottom',
      color: 'success',
    });
  };

  return (
    <IonPage>
      <IonHeader className="app-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Libro Vivo</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <div className="screen">
          <IonCard className="book-document">
            <IonCardContent>
              <div className="book-document__top">
                <span className="book-document__icon">
                  <IonIcon icon={documentTextOutline} />
                </span>
                <div>
                  <span className="chip chip--green">Documento oficial</span>
                  <h1>Código de convivencia</h1>
                  <p>Padel Social SD · Actualizado por el club</p>
                </div>
              </div>

              <div className="reading-progress">
                <div className="reading-progress__labels">
                  <span>Progreso de lectura</span>
                  <strong>{progress}%</strong>
                </div>
                <IonProgressBar value={progress / 100} className="reading-progress__bar" />
                <p>
                  Regla {ruleLabel} de {String(RULES.length).padStart(2, '0')}
                </p>
              </div>
            </IonCardContent>
          </IonCard>

          <IonCard className="rules-card">
            <IonCardHeader>
              <IonCardTitle>Índice de reglas</IonCardTitle>
              <IonCardSubtitle>Toca una regla para leerla</IonCardSubtitle>
            </IonCardHeader>
            <IonList lines="none" className="rules-list">
              {RULES.map((rule) => {
                const active = rule.id === activeRuleId;
                return (
                  <IonItem
                    key={rule.id}
                    button
                    lines="none"
                    className={`rule-item${active ? ' rule-item--active' : ''}`}
                    onClick={() => setActiveRuleId(rule.id)}
                  >
                    <span slot="start" className={`rule-number${active ? ' is-active' : ''}`}>
                      {String(rule.id).padStart(2, '0')}
                    </span>
                    <IonLabel>
                      <h3>{rule.title}</h3>
                      <p>{rule.summary}</p>
                    </IonLabel>
                    <IonIcon
                      slot="end"
                      icon={active ? checkmarkCircle : chevronForwardOutline}
                      className={active ? 'rule-item__check' : 'rule-item__chevron'}
                    />
                  </IonItem>
                );
              })}
            </IonList>
          </IonCard>

          <IonCard className="rule-content">
            <IonCardHeader>
              <p className="eyebrow">REGLA {ruleLabel}</p>
              <IonCardTitle>{activeRule.title}</IonCardTitle>
              <IonCardSubtitle>{activeRule.summary}</IonCardSubtitle>
            </IonCardHeader>
            <IonCardContent>
              <div className="rule-content__body">
                {activeRule.content.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              {activeRule.keyPoints && (
                <div className="rule-keypoints">
                  <h4>En la práctica</h4>
                  <ul>
                    {activeRule.keyPoints.map((point) => (
                      <li key={point}>
                        <IonIcon icon={checkmarkCircleOutline} />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="accept-block">
                <p className="accept-note">Al aceptar, confirmas que leíste y te comprometes a cumplir estas reglas.</p>
                <IonButton
                  expand="block"
                  className={accepted ? 'btn-outline' : 'btn-primary'}
                  onClick={acceptCode}
                  disabled={accepted}
                >
                  <IonIcon slot="start" icon={accepted ? checkmarkCircle : checkmarkCircleOutline} />
                  {accepted ? 'Código aceptado' : 'Aceptar código del club'}
                </IonButton>
                {accepted && (
                  <p className="accepted-note">
                    <IonIcon icon={shieldCheckmarkOutline} />
                    Aceptado el 27 nov 2026
                  </p>
                )}
              </div>
            </IonCardContent>
          </IonCard>
        </div>
      </IonContent>

      <BottomNav />
    </IonPage>
  );
};

export default Book;
