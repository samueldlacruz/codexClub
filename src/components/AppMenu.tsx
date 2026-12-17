import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonNote,
  IonToolbar,
  useIonAlert,
} from '@ionic/react';
import {
  bookOutline,
  chatbubblesOutline,
  cloudOfflineOutline,
  homeOutline,
  locationOutline,
  logOutOutline,
  personOutline,
  shareSocialOutline,
} from 'ionicons/icons';
import { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import BrandLogo from './BrandLogo';
import './AppMenu.css';

const NAV_ITEMS = [
  { path: '/home', label: 'Inicio', icon: homeOutline },
  { path: '/book', label: 'Libro Vivo', icon: bookOutline },
  { path: '/feedback', label: 'Feedback', icon: chatbubblesOutline },
  { path: '/profile', label: 'Perfil', icon: personOutline },
  { path: '/offline', label: 'Modo Offline', icon: cloudOfflineOutline },
  { path: '/localizacion', label: 'Llegada al club', icon: locationOutline },
  { path: '/share', label: 'Compartir documentos', icon: shareSocialOutline },
];

interface AppMenuProps {
  disabled?: boolean;
}

const AppMenu: React.FC<AppMenuProps> = ({ disabled = false }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [presentAlert] = useIonAlert();
  const menuRef = useRef<HTMLIonMenuElement>(null);

  const closeMenu = () => {
    void menuRef.current?.close();
  };

  const confirmLogout = () => {
    presentAlert({
      header: 'Cerrar sesión',
      message: '¿Seguro que quieres salir de CodexClub?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Salir',
          role: 'destructive',
          handler: () => {
            void menuRef.current?.close();
            navigate('/welcome');
          },
        },
      ],
    });
  };

  return (
    <IonMenu
      ref={menuRef}
      menuId="app-menu"
      contentId="main"
      type="overlay"
      disabled={disabled}
      swipeGesture={!disabled}
      className="app-menu"
    >
      <IonHeader className="menu-header">
        <IonToolbar className="menu-hero">
          <div className="menu-hero__inner">
            <BrandLogo variant="light" size="sm" />
            <div className="menu-hero__user">
              <div className="avatar avatar--md avatar--hero">SD</div>
              <div>
                <h2>Samuel de la Cruz</h2>
                <p>Padel Social SD</p>
              </div>
            </div>
          </div>
        </IonToolbar>
      </IonHeader>
      <IonContent className="menu-content">
        <IonList lines="none" className="menu-list">
          <IonListHeader>MI CLUB</IonListHeader>
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.path;
            return (
              <IonItem
                key={item.path}
                routerLink={item.path}
                routerDirection="none"
                lines="none"
                className={`menu-item${active ? ' menu-item--active' : ''}`}
                onClick={closeMenu}
              >
                <IonIcon slot="start" icon={item.icon} />
                <IonLabel>{item.label}</IonLabel>
                {active && <span slot="end" className="menu-active-dot" />}
              </IonItem>
            );
          })}
        </IonList>

        <div className="menu-footer">
          <IonItem button lines="none" className="menu-item menu-item--danger" onClick={confirmLogout}>
            <IonIcon slot="start" icon={logOutOutline} />
            <IonLabel>Cerrar sesión</IonLabel>
          </IonItem>
          <IonNote className="menu-version">CodexClub · Mockup v1.0</IonNote>
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default AppMenu;
