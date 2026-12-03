import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { SyncAdapter } from './offline.service';
import { OfflineService } from './offline.service';

const networkMock = vi.hoisted(() => ({
  listeners: [] as ((status: { connected: boolean; connectionType: string }) => void)[],
  status: { connected: false, connectionType: 'wifi' as string },
}));

vi.mock('@capacitor/network', () => ({
  Network: {
    addListener: vi.fn(async (_event: string, cb: (status: { connected: boolean; connectionType: string }) => void) => {
      networkMock.listeners.push(cb);
      return {
        remove: vi.fn(async () => {
          const index = networkMock.listeners.indexOf(cb);
          if (index >= 0) networkMock.listeners.splice(index, 1);
        }),
      };
    }),
    getStatus: vi.fn(async () => ({ ...networkMock.status })),
  },
}));

interface TestAdapter {
  adapter: SyncAdapter;
  sendCalls: string[];
  shouldFail: () => boolean;
  setShouldFail: (value: boolean) => void;
}

const createTestAdapter = (): TestAdapter => {
  const state = { fail: false };
  const sendCalls: string[] = [];

  return {
    sendCalls,
    shouldFail: () => state.fail,
    setShouldFail: (value: boolean) => {
      state.fail = value;
    },
    adapter: {
      name: 'test-adapter',
      send: vi.fn(async (record) => {
        sendCalls.push(record.id);
        if (state.fail) {
          throw new Error('fallo simulado en test');
        }
      }),
    },
  };
};

let dbCounter = 0;
let service: OfflineService;
let adapterInfo: TestAdapter;

const createService = (): OfflineService => {
  dbCounter += 1;
  return new OfflineService({ storageName: `test_offline_${dbCounter}`, adapter: adapterInfo.adapter });
};

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  networkMock.listeners.length = 0;
  networkMock.status = { connected: false, connectionType: 'wifi' };
  adapterInfo = createTestAdapter();
  service = createService();
});

afterEach(async () => {
  await service.destroy();
  networkMock.listeners.length = 0;
});

describe('offline.service', () => {
  test('guarda registros con id único y estado pendiente', async () => {
    const first = await service.saveRecord({ text: 'uno' });
    const second = await service.saveRecord({ text: 'dos' });

    expect(first.id).not.toBe(second.id);
    expect(first.id).toBeTruthy();
    expect(first.syncState).toBe('pending');
    expect(second.syncState).toBe('pending');
    expect(service.getPendingRecords()).toHaveLength(2);
    expect(adapterInfo.sendCalls).toHaveLength(0);
  });

  test('persiste los registros en Ionic Storage y sobrevive a reinicios', async () => {
    await service.saveRecord({ text: 'persistido' });
    await service.destroy();

    const revived = new OfflineService({ storageName: `test_offline_${dbCounter}`, adapter: adapterInfo.adapter });
    await revived.init();

    const records = revived.snapshot().records;
    expect(records).toHaveLength(1);
    expect(records[0].data.text).toBe('persistido');
    expect(records[0].syncState).toBe('pending');
    await revived.destroy();
  });

  test('recupera registros que quedaron en syncing tras un cierre inesperado', async () => {
    const record = await service.saveRecord({ text: 'a medias' });
    await service.updateSyncState(record.id, 'syncing');
    await service.destroy();

    const revived = new OfflineService({ storageName: `test_offline_${dbCounter}`, adapter: adapterInfo.adapter });
    await revived.init();

    expect(revived.snapshot().records[0].syncState).toBe('pending');
    await revived.destroy();
  });

  test('sincroniza pendientes al recuperar la conexión', async () => {
    await service.init();
    await service.saveRecord({ text: 'offline 1' });
    await service.saveRecord({ text: 'offline 2' });
    expect(service.getPendingRecords()).toHaveLength(2);

    // Simula la reconexión: estado real pasa a conectado y llega el evento.
    networkMock.status = { connected: true, connectionType: 'wifi' };
    networkMock.listeners.forEach((listener) => listener({ connected: true, connectionType: 'wifi' }));

    await vi.waitFor(() => {
      expect(service.getPendingRecords()).toHaveLength(0);
    });
    expect(adapterInfo.sendCalls).toHaveLength(2);
    expect(service.snapshot().records.every((record) => record.syncState === 'synced')).toBe(true);
  });

  test('no envía dos veces el mismo registro', async () => {
    networkMock.status = { connected: true, connectionType: 'wifi' };
    await service.init();
    await service.saveRecord({ text: 'único' });

    await vi.waitFor(() => {
      expect(service.getPendingRecords()).toHaveLength(0);
      expect(service.snapshot().syncing).toBe(false);
    });
    expect(adapterInfo.sendCalls).toHaveLength(1);

    const secondSync = await service.sync();
    expect(secondSync.sent).toBe(0);
    expect(adapterInfo.sendCalls).toHaveLength(1);
  });

  test('evita sincronizaciones concurrentes', async () => {
    await service.init();
    await service.saveRecord({ text: 'concurrente' });
    await service.saveRecord({ text: 'concurrente 2' });

    // La reconexión dispara el sync automático (guard queda activo de forma síncrona).
    networkMock.listeners.forEach((listener) => listener({ connected: true, connectionType: 'wifi' }));

    const concurrent = await service.sync();
    expect(concurrent.skipped).toBe('already-syncing');

    await vi.waitFor(() => {
      expect(service.getPendingRecords()).toHaveLength(0);
      expect(service.snapshot().syncing).toBe(false);
    });
    expect(adapterInfo.sendCalls).toHaveLength(2);
  });

  test('un fallo de envío deja estado error sin perder el dato', async () => {
    networkMock.status = { connected: true, connectionType: 'wifi' };
    await service.init();
    adapterInfo.setShouldFail(true);

    const record = await service.saveRecord({ text: 'importante' });
    await vi.waitFor(() => {
      expect(service.snapshot().records[0].syncState).toBe('error');
      expect(service.snapshot().syncing).toBe(false);
    });

    const stored = service.snapshot().records[0];
    expect(stored.data.text).toBe('importante');
    expect(stored.syncError).toBe('fallo simulado en test');
    expect(service.getPendingRecords()).toHaveLength(0);

    // Al dejar de fallar, el registro en error se reenvía y se recupera.
    adapterInfo.setShouldFail(false);
    const result = await service.sync();
    expect(result.sent).toBe(1);
    expect(result.failed).toBe(0);
    expect(service.snapshot().records[0].syncState).toBe('synced');
    expect(service.snapshot().records[0].id).toBe(record.id);
  });

  test('no sincroniza si no hay conexión efectiva', async () => {
    await service.init();
    await service.saveRecord({ text: 'esperando red' });

    const result = await service.sync();
    expect(result.skipped).toBe('offline');
    expect(adapterInfo.sendCalls).toHaveLength(0);
    expect(service.getPendingRecords()).toHaveLength(1);
  });

  test('archiva los registros sincronizados sin borrarlos del storage', async () => {
    networkMock.status = { connected: true, connectionType: 'wifi' };
    await service.init();
    await service.saveRecord({ text: 'archivar' });

    await vi.waitFor(() => {
      expect(service.snapshot().records[0].syncState).toBe('synced');
      expect(service.snapshot().syncing).toBe(false);
    });

    const archived = await service.archiveSynced();
    expect(archived).toBe(1);
    expect(service.snapshot().records).toHaveLength(0);
    expect(service.snapshot().archivedCount).toBe(1);

    await service.clearArchive();
    expect(service.snapshot().archivedCount).toBe(0);
  });

  test('updateSyncState refleja los cuatro estados visibles', async () => {
    await service.init();
    const record = await service.saveRecord({ text: 'estados' });

    await service.updateSyncState(record.id, 'syncing');
    expect(service.snapshot().records[0].syncState).toBe('syncing');

    await service.updateSyncState(record.id, 'synced');
    expect(service.snapshot().records[0].syncState).toBe('synced');

    await service.updateSyncState(record.id, 'error', 'fallo');
    const stored = service.snapshot().records[0];
    expect(stored.syncState).toBe('error');
    expect(stored.syncError).toBe('fallo');

    await service.updateSyncState(record.id, 'pending');
    expect(service.snapshot().records[0].syncState).toBe('pending');
    expect(service.snapshot().records[0].syncError).toBeUndefined();
  });

  test('los suscriptores reciben cambios de estado', async () => {
    await service.init();
    const seen: boolean[] = [];
    const unsubscribe = service.subscribe((snapshot) => seen.push(snapshot.effectiveOnline));

    await service.saveRecord({ text: 'observable' });
    expect(seen.length).toBeGreaterThan(0);

    unsubscribe();
    const countAfterUnsubscribe = seen.length;
    await flush();
    expect(seen.length).toBe(countAfterUnsubscribe);
  });
});
