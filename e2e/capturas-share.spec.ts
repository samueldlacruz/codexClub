import { expect, test } from '@playwright/test';

/**
 * Genera las capturas del módulo "Compartir documentos del club"
 * (flujo Wi-Fi Direct simulado):
 * - captura-03-share-inicial.png: pantalla inicial con requisitos
 * - captura-04-share-descubrimiento.png: dispositivos cercanos hallados
 * - captura-05-share-conexion.png: conexión P2P establecida
 * - captura-06-share-recibido.png: reglamento en la bandeja de recibidos
 */
test('capturas de compartir documentos (Wi-Fi Direct simulado)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/share');

  await expect(page.getByRole('heading', { name: 'Transferencia directa sin Internet' })).toBeVisible();

  // 1) Estado inicial con el modo demostración activo
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/captura-03-share-inicial.png', fullPage: false });

  // 2) Descubrimiento de dispositivos cercanos
  await page.getByRole('button', { name: 'Buscar dispositivos' }).click();
  await expect(page.getByText('Pixel 7 de Luis')).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Galaxy S23 de Ana')).toBeVisible();
  await page.getByText('Pixel 7 de Luis').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/captura-04-share-descubrimiento.png', fullPage: false });

  // 3) Selección del dispositivo y conexión
  await page.getByRole('button', { name: /Pixel 7 de Luis/ }).click();
  await page.getByRole('button', { name: 'Conectar', exact: true }).click();
  await expect(page.getByText('Conectado · Cliente')).toBeVisible({ timeout: 5000 });
  await page.locator('.connection-card').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/captura-05-share-conexion.png', fullPage: false });

  // 4) Recepción del documento de prueba en la otra extremidad
  // Se pulsa el host del web component (el role="tab" interno no expone el texto).
  await page.locator('ion-segment-button').nth(1).click();
  await expect(page.locator('.doc-card--received').first()).toBeVisible({ timeout: 5000 });
  await page.locator('.doc-card--received').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/captura-06-share-recibido.png', fullPage: false });
});
