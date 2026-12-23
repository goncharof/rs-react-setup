import { expect, test } from '@playwright/test';
import { openCatalog } from './support/catalog';

test('shows the 404 page for an unknown route', async ({ page }) => {
  await openCatalog(page, '/no/such/page');

  await expect(page.getByRole('heading', { name: '404 — Page not found' })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('/no/such/page');
  await expect(page.getByRole('heading', { level: 1, name: 'Character Catalog' })).toBeVisible();
});

test('shows the 404 page for an unknown path under a known one', async ({ page }) => {
  await openCatalog(page, '/character/1/episodes');

  await expect(page.getByRole('heading', { name: '404 — Page not found' })).toBeVisible();
});

test('leads from the 404 page back to the catalog', async ({ page }) => {
  const catalog = await openCatalog(page, '/nowhere');

  await page.getByRole('link', { name: 'Back to the catalog' }).click();

  await expect(page).toHaveURL('/?page=1');
  await expect(catalog.cards).toHaveCount(20);
});
