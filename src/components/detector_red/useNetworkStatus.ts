
import { useEffect, useState } from 'react';
import { Network, ConnectionStatus } from '@capacitor/network';
import type { PluginListenerHandle } from '@capacitor/core';

export interface NetworkState {
  connected: boolean;
  connectionType: string;
  isLoading: boolean;
}

export const useNetworkStatus = (): NetworkState => {

  // Estado inicial del detector
  const [networkState, setNetworkState] = useState<NetworkState>({
    connected: false,
    connectionType: 'unknown',
    isLoading: true
  });

  useEffect(() => {

    let isActive = true;
    let hasReceivedEvent = false;
    let networkListener: PluginListenerHandle | undefined;

    const initializeNetworkListener = async () => {
      try {

        // Escuchar cambios de conexión en tiempo real
        networkListener = await Network.addListener(
          'networkStatusChange',
          (status: ConnectionStatus) => {

            hasReceivedEvent = true;

            if (isActive) {
              setNetworkState({
                connected: status.connected,
                connectionType: status.connectionType,
                isLoading: false
              });

              console.log('Estado de red:', status.connected);
              console.log('Tipo de conexión:', status.connectionType);
            }
          }
        );

        // Si el componente se desmontó mientras se creaba el listener
        if (!isActive) {
          await networkListener.remove();
          return;
        }

        // Consultar el estado actual de la conexión
        const status = await Network.getStatus();

        // Evitar sobrescribir un cambio de red recibido durante la consulta
        if (isActive && !hasReceivedEvent) {
          setNetworkState({
            connected: status.connected,
            connectionType: status.connectionType,
            isLoading: false
          });
        }

      } catch (error) {
        console.error('Error al detectar la conexión:', error);

        if (isActive) {
          setNetworkState({
            connected: false,
            connectionType: 'unknown',
            isLoading: false
          });
        }
      }
    };

    initializeNetworkListener();

    // Limpiar el listener al desmontar el componente
    return () => {
      isActive = false;

      if (networkListener) {
        networkListener.remove();
      }
    };

  }, []);

  return networkState;
};
