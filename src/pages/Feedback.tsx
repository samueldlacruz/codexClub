import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonMenuButton,
  IonModal,
  IonPage,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonActionSheet,
  useIonToast,
} from '@ionic/react';
import {
  chatbubbleEllipsesOutline,
  handLeftOutline,
  heartOutline,
  lockClosedOutline,
  paperPlaneOutline,
  sparklesOutline,
} from 'ionicons/icons';
import { useRef, useState } from 'react';

import BottomNav from '../components/BottomNav';
import { MEMBERS } from '../data/mock';
import type { Member } from '../data/mock';
import { useLongPress } from '../hooks/useLongPress';
import './Feedback.css';

type FeedbackType = 'positive' | 'constructive';

interface MemberCardProps {
  member: Member;
  onLongPress: (member: Member) => void;
}

const MemberCard: React.FC<MemberCardProps> = ({ member, onLongPress }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const didLongPressRef = useLongPress(buttonRef, () => onLongPress(member));

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (didLongPressRef.current) {
      event.preventDefault();
      didLongPressRef.current = false;
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className="member-card"
      onClick={handleClick}
      aria-label={`${member.name}. Mantén presionado para dar feedback.`}
      title="Mantén presionado para dar feedback"
    >
      <span className={`avatar avatar--${member.tone} member-card__avatar`}>{member.initials}</span>
      <span className="member-card__body">
        <span className="member-card__name">{member.name}</span>
        <span className="member-card__role">{member.role}</span>
      </span>
      <span className="member-card__hint">
        <IonIcon icon={handLeftOutline} />
      </span>
    </button>
  );
};

const Feedback: React.FC = () => {
  const [presentActionSheet] = useIonActionSheet();
  const [presentToast] = useIonToast();
  const [feedbackFor, setFeedbackFor] = useState<Member | null>(null);
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('positive');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const startFeedback = (member: Member, type: FeedbackType) => {
    setFeedbackFor(member);
    setFeedbackType(type);
    setMessage('');
  };

  const openMemberActions = (member: Member) => {
    void presentActionSheet({
      header: member.name,
      subHeader: 'Elige el tipo de feedback',
      buttons: [
        { text: 'Feedback positivo', handler: () => startFeedback(member, 'positive') },
        { text: 'Feedback constructivo', handler: () => startFeedback(member, 'constructive') },
        { text: 'Cancelar', role: 'cancel' },
      ],
    });
  };

  const sendFeedback = () => {
    if (!feedbackFor || !message.trim()) {
      return;
    }

    const memberName = feedbackFor.name;
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setFeedbackFor(null);
      setMessage('');
      void presentToast({
        message: `Feedback enviado a ${memberName}`,
        duration: 1800,
        position: 'bottom',
        color: 'success',
      });
    }, 600);
  };

  return (
    <IonPage>
      <IonHeader className="app-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Feedback</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <div className="screen">
          <section className="feedback-hero">
            <p className="eyebrow">CULTURA DEL CLUB</p>
            <h1>Feedback que une</h1>
            <p className="muted">
              Reconoce lo que suma y comparte lo que podemos mejorar. Mantén presionado a un compañero para empezar.
            </p>
          </section>

          <IonCard className="feedback-guide-card">
            <IonCardContent>
              <span className="feedback-guide-card__icon">
                <IonIcon icon={sparklesOutline} />
              </span>
              <div>
                <h3>Un gesto, dos impactos</h3>
                <p>
                  El feedback positivo refuerza la cultura; el constructivo la mejora. Sé específico, breve y
                  respetuoso.
                </p>
              </div>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Compañeros</h2>
            <span className="hint">Mantén presionado</span>
          </div>

          <div className="member-list">
            {MEMBERS.map((member) => (
              <MemberCard key={member.id} member={member} onLongPress={openMemberActions} />
            ))}
          </div>
        </div>
      </IonContent>

      <BottomNav />

      <IonModal
        isOpen={feedbackFor !== null}
        onDidDismiss={() => {
          setFeedbackFor(null);
          setMessage('');
        }}
        className="feedback-modal"
        breakpoints={[0, 0.72]}
        initialBreakpoint={0.72}
      >
        <IonContent className="feedback-modal__content">
          <div className="feedback-sheet">
            <div className="feedback-sheet__handle" />
            {feedbackFor && (
              <>
                <div className="feedback-sheet__member">
                  <span className={`avatar avatar--${feedbackFor.tone} feedback-sheet__avatar`}>
                    {feedbackFor.initials}
                  </span>
                  <div>
                    <h2>{feedbackFor.name}</h2>
                    <p>{feedbackFor.role}</p>
                  </div>
                </div>

                <div className="feedback-sheet__types">
                  <button
                    type="button"
                    className={`type-chip${feedbackType === 'positive' ? ' type-chip--active' : ''}`}
                    onClick={() => setFeedbackType('positive')}
                  >
                    <IonIcon icon={heartOutline} />
                    Positivo
                  </button>
                  <button
                    type="button"
                    className={`type-chip${feedbackType === 'constructive' ? ' type-chip--active' : ''}`}
                    onClick={() => setFeedbackType('constructive')}
                  >
                    <IonIcon icon={chatbubbleEllipsesOutline} />
                    Constructivo
                  </button>
                </div>

                <IonTextarea
                  className="feedback-sheet__textarea"
                  label="Tu mensaje"
                  labelPlacement="stacked"
                  fill="outline"
                  placeholder={
                    feedbackType === 'positive' ? '¿Qué hizo grande a este compañero?' : '¿Qué podría mejorar y cómo?'
                  }
                  value={message}
                  onIonInput={(event) => setMessage(event.detail.value ?? '')}
                  autoGrow
                  maxlength={280}
                  counter
                />

                <p className="feedback-sheet__hint">
                  <IonIcon icon={lockClosedOutline} />
                  Tu feedback se comparte con el club y la persona.
                </p>

                <IonButton
                  expand="block"
                  className="btn-primary"
                  onClick={sendFeedback}
                  disabled={!message.trim() || sending}
                >
                  <IonIcon slot="start" icon={paperPlaneOutline} />
                  {sending ? 'Enviando...' : 'Enviar feedback'}
                </IonButton>
                <IonButton
                  expand="block"
                  fill="clear"
                  className="feedback-sheet__cancel"
                  onClick={() => setFeedbackFor(null)}
                >
                  Cancelar
                </IonButton>
              </>
            )}
          </div>
        </IonContent>
      </IonModal>
    </IonPage>
  );
};

export default Feedback;
