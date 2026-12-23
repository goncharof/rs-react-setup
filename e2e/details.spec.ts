import { expect, test } from '@playwright/test';
import { holdDetails, openCatalog } from './support/catalog';

test('selects no character on first load', async ({ page }) => {
  const catalog = await openCatalog(page, '/');

  await expect(catalog.cards).toHaveCount(20);
  await expect(catalog.details).toBeHidden();
});

test('opens the details beside the list with a loading indicator, then closes them', async ({
  page,
}) => {
  const catalog = await openCatalog(page, '/?page=1');
  const release = await holdDetails(page);

  await catalog.card('Morty 2').click();

  await expect(page).toHaveURL('/character/2?page=1');
  await expect(catalog.details.getByText('Loading details…')).toBeVisible();
  await expect(catalog.cards).toHaveCount(20);

  release();

  await expect(catalog.details.getByRole('heading', { name: 'Morty 2' })).toBeVisible();
  await expect(catalog.details.getByText('Loading details…')).toBeHidden();
  await expect(catalog.details).toContainText('Earth (C-137)');
  await expect(catalog.card('Morty 2')).toHaveAttribute('aria-current', 'true');

  await catalog.closeDetails.click();

  await expect(page).toHaveURL('/?page=1');
  await expect(catalog.details).toBeHidden();
  await expect(catalog.cards).toHaveCount(20);
});

test('keeps the page and the search in the URL while details open and close', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=2&search=r');

  await catalog.card('Summer 28').click();

  await expect(page).toHaveURL('/character/28?page=2&search=r');
  await expect(catalog.details.getByRole('heading', { name: 'Summer 28' })).toBeVisible();

  await catalog.closeDetails.click();

  await expect(page).toHaveURL('/?page=2&search=r');
  await expect(catalog.pagination).toContainText('Page 2 of 2');
  await expect(catalog.searchBox).toHaveValue('r');
});

test('opens the details from a direct link and keeps them after a reload', async ({ page }) => {
  const catalog = await openCatalog(page, '/character/7?page=1');

  await expect(catalog.details.getByRole('heading', { name: 'Morty 7' })).toBeVisible();
  await expect(catalog.cards).toHaveCount(20);

  await page.reload();

  await expect(page).toHaveURL('/character/7?page=1');
  await expect(catalog.details.getByRole('heading', { name: 'Morty 7' })).toBeVisible();
});

test('switches to another character and goes back with the browser', async ({ page }) => {
  const catalog = await openCatalog(page, '/character/1?page=1');
  await expect(catalog.details.getByRole('heading', { name: 'Rick 1' })).toBeVisible();

  await catalog.card('Beth 4').click();

  await expect(page).toHaveURL('/character/4?page=1');
  await expect(catalog.details.getByRole('heading', { name: 'Beth 4' })).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL('/character/1?page=1');
  await expect(catalog.details.getByRole('heading', { name: 'Rick 1' })).toBeVisible();
});

test('says so when the character does not exist', async ({ page }) => {
  const catalog = await openCatalog(page, '/character/999?page=1');

  await expect(catalog.details.getByText('Character not found.')).toBeVisible();
  await expect(catalog.cards).toHaveCount(20);
});
