import { IonIcon } from '@ionic/react';
import {
  cloudDoneOutline,
  cloudOfflineOutline
} from 'ionicons/icons';

import { useNetworkStatus } from './useNetworkStatus';
import './NetworkIndicator.css';

const NetworkIndicator: React.FC = () => {

  // Obtener el estado de conectividad
  const { connected, connectionType, isLoading } = useNetworkStatus();

  // Mientras se consulta el estado inicial
  if (isLoading) {
    return (
      <div className="network-banner network-loading">
        <span>Verificando conexión...</span>
      </div>
    );
  }

  return (
    <div
      className={`network-banner ${
        connected ? 'network-online' : 'network-offline'
      }`}
      role="status"
      aria-live="polite"
    >
      <IonIcon
        icon={connected ? cloudDoneOutline : cloudOfflineOutline}
      />

      <span>
        {connected ? 'En línea' : 'Sin conexión'}
      </span>

      {connected && (
        <small className="network-type">
          {connectionType === 'wifi'
            ? 'WiFi'
            : connectionType === 'cellular'
            ? 'Datos móviles'
            : connectionType}
        </small>
      )}
    </div>
  );
};

export default NetworkIndicator;
