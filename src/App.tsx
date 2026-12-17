import { IonApp, IonRouterOutlet, IonSplitPane, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { addIcons } from 'ionicons';
import { chevronDownCircle } from 'ionicons/icons';
import { useEffect } from 'react';
import { Navigate, Route, useLocation } from 'react-router-dom';

import Share from './compartir/Share';
import AppMenu from './components/AppMenu';
import Localizacion from './localizacion/Localizacion';
import OfflineDemo from './modo_offline/OfflineDemo';
import { offlineService } from './modo_offline/offline.service';
import Book from './pages/Book';
import Feedback from './pages/Feedback';
import Home from './pages/Home';
import Profile from './pages/Profile';
import Welcome from './pages/Welcome';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Theme variables */
import './theme/variables.css';
import './theme/global.css';

setupIonicReact({ mode: 'md' });

addIcons({ chevronDownCircle });

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isWelcome = pathname === '/welcome';

  return (
    <IonSplitPane contentId="main" when="(min-width: 992px)" disabled={isWelcome}>
      <AppMenu disabled={isWelcome} />
      <IonRouterOutlet id="main">
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/home" element={<Home />} />
        <Route path="/book" element={<Book />} />
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/offline" element={<OfflineDemo />} />
        <Route path="/localizacion" element={<Localizacion />} />
        <Route path="/share" element={<Share />} />
        <Route path="/" element={<Navigate to="/welcome" replace />} />
        <Route path="*" element={<Navigate to="/welcome" replace />} />
      </IonRouterOutlet>
    </IonSplitPane>
  );
};

const App: React.FC = () => {
  // Inicializa Ionic Storage y el listener de red para el módulo offline-first.
  useEffect(() => {
    void offlineService.init().catch((error) => console.error('Error al iniciar offline.service:', error));
  }, []);

  return (
    <IonApp>
      <IonReactRouter>
        <AppShell />
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
