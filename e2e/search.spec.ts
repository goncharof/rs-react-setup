import { expect, test } from '@playwright/test';
import { openCatalog } from './support/catalog';

test('filters the list, puts the search into the URL and resets the page to 1', async ({
  page,
}) => {
  const catalog = await openCatalog(page, '/?page=2');
  await expect(catalog.pagination).toContainText('Page 2 of 3');

  await catalog.searchBox.fill('rick');
  await catalog.searchButton.click();

  await expect(page).toHaveURL('/?page=1&search=rick');
  await expect(catalog.cards).toHaveCount(9);
  await expect(catalog.cards.filter({ hasText: 'Rick' })).toHaveCount(9);
  await expect(catalog.pagination).toContainText('Page 1 of 1');
});

test('searches when Enter is pressed', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1');

  await catalog.searchBox.fill('beth');
  await catalog.searchBox.press('Enter');

  await expect(page).toHaveURL('/?page=1&search=beth');
  await expect(catalog.card('Beth 4')).toBeVisible();
  await expect(catalog.card('Rick 1')).toBeHidden();
});

test('restores the search from the URL after a reload', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1&search=morty');

  await expect(catalog.searchBox).toHaveValue('morty');
  await expect(catalog.cards.filter({ hasText: 'Morty' })).toHaveCount(9);

  await page.reload();

  await expect(page).toHaveURL('/?page=1&search=morty');
  await expect(catalog.searchBox).toHaveValue('morty');
  await expect(catalog.cards).toHaveCount(9);
});

test('keeps the search when the page changes', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1&search=r');
  await expect(catalog.pagination).toContainText('Page 1 of 2');

  await catalog.next.click();

  await expect(page).toHaveURL('/?page=2&search=r');
  await expect(catalog.searchBox).toHaveValue('r');
  await expect(catalog.pagination).toContainText('Page 2 of 2');
});

test('shows the whole list again when the search is cleared', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1&search=rick');
  await expect(catalog.cards).toHaveCount(9);

  await catalog.searchBox.clear();
  await catalog.searchButton.click();

  await expect(page).toHaveURL('/?page=1');
  await expect(catalog.cards).toHaveCount(20);
  await expect(catalog.pagination).toContainText('Page 1 of 3');
});

test('says so when nothing matches', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1');

  await catalog.searchBox.fill('birdperson');
  await catalog.searchButton.click();

  await expect(page).toHaveURL('/?page=1&search=birdperson');
  await expect(page.getByText('No characters found.')).toBeVisible();
  await expect(catalog.pagination).toBeHidden();
});
