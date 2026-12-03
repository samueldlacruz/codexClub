import { useEffect, useSyncExternalStore } from 'react';

import type { OfflineRecord, OfflineSnapshot, SyncResult } from './offline.service';
import { offlineService } from './offline.service';

export interface UseOfflineActions {
  saveRecord: (data: Record<string, unknown>) => Promise<OfflineRecord>;
  syncNow: () => Promise<SyncResult>;
  archiveSynced: () => Promise<number>;
  clearArchive: () => Promise<number>;
  deleteRecord: (id: string) => Promise<void>;
  setSimulatedOffline: (value: boolean) => void;
  setDemoFailureEnabled: (value: boolean) => void;
}

export type UseOfflineState = OfflineSnapshot & UseOfflineActions;

/**
 * Vincula el servicio offline (singleton) con React:
 * inicializa Storage/red una vez y re-renderiza ante cada cambio
 * usando useSyncExternalStore (referencias de snapshot estables).
 */
export const useOffline = (): UseOfflineState => {
  const snapshot = useSyncExternalStore(
    (onStoreChange) => offlineService.subscribe(onStoreChange),
    () => offlineService.snapshot(),
  );

  useEffect(() => {
    void offlineService.init().catch((error) => console.error('Error al iniciar offline.service:', error));
  }, []);

  return {
    ...snapshot,
    saveRecord: (data) => offlineService.saveRecord(data),
    syncNow: () => offlineService.sync(),
    archiveSynced: () => offlineService.archiveSynced(),
    clearArchive: () => offlineService.clearArchive(),
    deleteRecord: (id) => offlineService.deleteRecord(id),
    setSimulatedOffline: (value) => offlineService.setSimulatedOffline(value),
    setDemoFailureEnabled: (value) => offlineService.setDemoFailureEnabled(value),
  };
};

export default useOffline;
