import { useSyncExternalStore } from 'react';

import type { ShareMode, ShareSnapshot, SentDocument } from './share.service';
import { shareService } from './share.service';

export interface UseShareActions {
  setDemoMode: (value: boolean) => void;
  discover: () => Promise<void>;
  selectPeer: (deviceAddress: string) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
  sendDocument: () => Promise<SentDocument | null>;
  setMode: (mode: ShareMode) => void;
  clearReceived: () => void;
}

export type UseShareState = ShareSnapshot & UseShareActions;

/**
 * Vincula el servicio de compartir (singleton) con React usando
 * useSyncExternalStore, igual que useOffline.
 */
export const useShare = (): UseShareState => {
  const snapshot = useSyncExternalStore(
    (onStoreChange) => shareService.subscribe(onStoreChange),
    () => shareService.snapshot(),
  );

  return {
    ...snapshot,
    setDemoMode: (value) => shareService.setDemoMode(value),
    discover: () => shareService.discover(),
    selectPeer: (deviceAddress) => shareService.selectPeer(deviceAddress),
    connect: () => shareService.connect(),
    disconnect: () => shareService.disconnect(),
    sendDocument: () => shareService.sendDocument(),
    setMode: (mode) => shareService.setMode(mode),
    clearReceived: () => shareService.clearReceived(),
  };
};

export default useShare;
