import { expect, test } from '@playwright/test';

/**
 * Genera las capturas del modo offline:
 * - captura-01-mensaje-offline.png: toast al guardar sin conexión
 * - captura-02-sincronizacion.png: estado Sincronizado tras reconectar
 */
test('capturas del modo offline', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/offline');

  await expect(page.getByRole('heading', { name: 'Guarda sin conexión' })).toBeVisible();

  // 1) Simular sin conexión
  await page.getByRole('switch', { name: 'Simular sin conexión' }).first().click();
  await expect(page.getByText('Sin conexión').first()).toBeVisible();

  // 2) Guardar un registro → toast con el mensaje amigable
  await page.getByLabel('Dato a registrar').fill('Asistencia al entrenamiento del viernes');
  await page.getByRole('button', { name: /Guardar registro/i }).click();

  const toast = page.getByText('Estás sin conexión, tus datos se guardarán localmente');
  await expect(toast).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/captura-01-mensaje-offline.png', fullPage: false });

  // 3) Recuperar la conexión → sincronización automática
  await toast.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => undefined);
  await page.getByRole('switch', { name: 'Simular sin conexión' }).first().click();

  await expect(page.getByText('Sincronizado · 1')).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Enviado correctamente \(demo local\)/)).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/captura-02-sincronizacion.png', fullPage: false });
});
