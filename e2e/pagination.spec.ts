import { expect, test } from '@playwright/test';
import { openCatalog } from './support/catalog';

test('adds page 1 to the URL and shows the first page with pagination', async ({ page }) => {
  const catalog = await openCatalog(page, '/');

  await expect(page).toHaveURL('/?page=1');
  await expect(page.getByRole('heading', { level: 1, name: 'Character Catalog' })).toBeVisible();
  await expect(catalog.cards).toHaveCount(20);
  await expect(catalog.card('Rick 1')).toBeVisible();
  await expect(catalog.pagination).toContainText('Page 1 of 3');
  await expect(catalog.previous).toBeHidden();
});

test('moves through the pages and keeps the URL in step with the list', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1');

  await catalog.next.click();

  await expect(page).toHaveURL('/?page=2');
  await expect(catalog.pagination).toContainText('Page 2 of 3');
  await expect(catalog.card('Rick 21')).toBeVisible();
  await expect(catalog.card('Rick 1')).toBeHidden();

  await catalog.next.click();

  await expect(page).toHaveURL('/?page=3');
  await expect(catalog.cards).toHaveCount(5);
  await expect(catalog.next).toBeHidden();

  await catalog.previous.click();

  await expect(page).toHaveURL('/?page=2');
  await expect(catalog.card('Rick 21')).toBeVisible();
});

test('opens the page from the URL and keeps it after a reload', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=3');

  await expect(catalog.pagination).toContainText('Page 3 of 3');
  await expect(catalog.card('Rick 41')).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL('/?page=3');
  await expect(catalog.card('Rick 41')).toBeVisible();
});

test('returns to the previous page with the browser Back button', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1');

  await catalog.next.click();
  await expect(catalog.pagination).toContainText('Page 2 of 3');
  await page.goBack();

  await expect(page).toHaveURL('/?page=1');
  await expect(catalog.pagination).toContainText('Page 1 of 3');
  await expect(catalog.card('Rick 1')).toBeVisible();
});

test('replaces a page that is not a number with page 1', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=abc');

  await expect(page).toHaveURL('/?page=1');
  await expect(catalog.pagination).toContainText('Page 1 of 3');
});
