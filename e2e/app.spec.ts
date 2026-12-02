import { expect, test } from '@playwright/test';

test('shows the welcome screen at the root url', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Tu club, sus reglas/i })).toBeVisible();
});

test('navigates to home after starting a session', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Iniciar sesión/i }).click();
  await expect(page.getByRole('heading', { name: /¡Hola, Samuel!/i })).toBeVisible();
});
