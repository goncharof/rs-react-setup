import { expect, test } from '@playwright/test';
import { openCatalog } from './support/catalog';

test('opens the About page from the navigation and returns to the catalog', async ({ page }) => {
  const catalog = await openCatalog(page, '/?page=1');
  const navigation = page.getByRole('navigation', { name: 'Main' });

  await navigation.getByRole('link', { name: 'About' }).click();

  await expect(page).toHaveURL('/about');
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'RS School React course' })).toHaveAttribute(
    'href',
    'https://rs.school/courses/reactjs',
  );

  await navigation.getByRole('link', { name: 'Characters' }).click();

  await expect(page).toHaveURL('/?page=1');
  await expect(catalog.cards).toHaveCount(20);
});
