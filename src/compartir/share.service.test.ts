import { afterEach, describe, expect, test } from 'vitest';

import { ShareService, TEST_DOCUMENT } from './share.service';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const createService = (): ShareService =>
  new ShareService({ delays: { discover: 10, connect: 10, sendStep: 5, receive: 10 } });

let service: ShareService;

afterEach(() => {
  service.destroy();
});

describe('share.service (simulación Wi-Fi Direct)', () => {
  test('arranca en idle sin dispositivos ni conexión', () => {
    service = createService();
    const snap = service.snapshot();

    expect(snap.phase).toBe('idle');
    expect(snap.peers).toHaveLength(0);
    expect(snap.connection).toBeNull();
    expect(snap.demoMode).toBe(true);
  });

  test('descubre dos dispositivos cercanos', async () => {
    service = createService();
    await service.discover();

    const snap = service.snapshot();
    expect(snap.phase).toBe('found');
    expect(snap.peers).toHaveLength(2);
    expect(snap.peers[0].deviceName).toBe('Pixel 7 de Luis');
    expect(snap.peers[1].deviceName).toBe('Galaxy S23 de Ana');
  });

  test('selecciona un dispositivo y conecta como Cliente', async () => {
    service = createService();
    await service.discover();

    service.selectPeer('a8:bb:cc:11:22:33');
    expect(service.snapshot().selectedPeer?.deviceName).toBe('Pixel 7 de Luis');

    await service.connect();

    const snap = service.snapshot();
    expect(snap.phase).toBe('connected');
    expect(snap.connection).toEqual({ role: 'Cliente', groupIp: '192.168.49.1' });
  });

  test('convierte en Group Owner al conectar con un peer que no lidera el grupo', async () => {
    service = createService();
    await service.discover();

    service.selectPeer('d4:ee:ff:44:55:66');
    await service.connect();

    expect(service.snapshot().connection?.role).toBe('Group Owner');
  });

  test('envía el reglamento con progreso 0 → 100', async () => {
    service = createService();
    await service.discover();
    service.selectPeer('a8:bb:cc:11:22:33');
    await service.connect();

    const sending = service.sendDocument();
    await wait(7);
    expect(service.snapshot().progress).toBeGreaterThan(0);
    expect(service.snapshot().phase).toBe('sending');

    const result = await sending;
    expect(result).not.toBeNull();
    expect(result?.name).toBe(TEST_DOCUMENT.name);
    expect(result?.toDevice).toBe('Pixel 7 de Luis');

    const snap = service.snapshot();
    expect(snap.progress).toBe(100);
    expect(snap.phase).toBe('connected');
    expect(snap.sent?.name).toBe(TEST_DOCUMENT.name);
  });

  test('recibe el documento una sola vez al estar en modo recibir', async () => {
    service = createService();
    service.setMode('receive');
    await service.discover();
    service.selectPeer('a8:bb:cc:11:22:33');
    await service.connect();

    await wait(40);

    const first = service.snapshot().received;
    expect(first).toHaveLength(1);
    expect(first[0].name).toBe(TEST_DOCUMENT.name);
    expect(first[0].fromDevice).toBe('Pixel 7 de Luis');

    await wait(40);
    expect(service.snapshot().received).toHaveLength(1);
  });

  test('desconexión limpia la conexión y vuelve a la lista', async () => {
    service = createService();
    await service.discover();
    service.selectPeer('a8:bb:cc:11:22:33');
    await service.connect();

    service.disconnect();

    const snap = service.snapshot();
    expect(snap.phase).toBe('found');
    expect(snap.connection).toBeNull();
    expect(snap.selectedPeer).toBeNull();
    expect(snap.peers).toHaveLength(2);
  });

  test('sin modo demostración no descubre y muestra error', async () => {
    service = createService();
    service.setDemoMode(false);

    await service.discover();

    const snap = service.snapshot();
    expect(snap.peers).toHaveLength(0);
    expect(snap.phase).toBe('idle');
    expect(snap.error).toContain('Wi-Fi Direct no está disponible');
  });

  test('destroy cancela el descubrimiento en curso', async () => {
    service = createService();
    const pending = service.discover();
    service.destroy();
    await pending;

    // El token invalidado impide publicar los peers tras destroy.
    expect(service.snapshot().peers).toHaveLength(0);
  });
});
