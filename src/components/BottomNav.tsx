import { IonFooter, IonIcon } from '@ionic/react';
import { bookOutline, chatbubblesOutline, homeOutline, personOutline } from 'ionicons/icons';
import { useLocation, useNavigate } from 'react-router-dom';

import './BottomNav.css';

const TABS = [
  { path: '/home', label: 'Inicio', icon: homeOutline },
  { path: '/book', label: 'Libro', icon: bookOutline },
  { path: '/feedback', label: 'Feedback', icon: chatbubblesOutline },
  { path: '/profile', label: 'Perfil', icon: personOutline },
];

const BottomNav: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <IonFooter className="app-footer">
      <nav className="bottom-nav" aria-label="Navegación principal">
        {TABS.map((tab) => {
          const active = pathname === tab.path;
          return (
            <button
              key={tab.path}
              type="button"
              className={`bottom-nav__item${active ? ' is-active' : ''}`}
              onClick={() => navigate(tab.path)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="bottom-nav__icon">
                <IonIcon icon={tab.icon} />
              </span>
              <span className="bottom-nav__label">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </IonFooter>
  );
};

export default BottomNav;
