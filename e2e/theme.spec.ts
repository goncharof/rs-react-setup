import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BACKPACK, openCartWith, openCatalog } from './support/shop';

function pageBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

test.describe('theme switch', () => {
  test('the shop starts in the light theme', async ({ page }) => {
    const shop = await openCatalog(page);

    await expect(shop.themeSwitch).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('the switch turns the dark theme on and off for the whole page', async ({ page }) => {
    const shop = await openCatalog(page);
    const lightBackground = await pageBackground(page);

    await shop.themeSwitch.click();

    await expect(shop.themeSwitch).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => pageBackground(page)).not.toBe(lightBackground);

    await shop.themeSwitch.click();

    await expect(shop.themeSwitch).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect.poll(() => pageBackground(page)).toBe(lightBackground);
  });

  test('the theme stays when moving between the pages and after a reload', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK]);
    await shop.themeSwitch.click();

    await shop.productsLink.click();
    await expect(shop.pageTitle('Products')).toBeVisible();
    await expect(shop.themeSwitch).toBeChecked();

    await page.reload();

    await expect(shop.themeSwitch).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('switching the theme leaves the cart as it is', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK, BACKPACK]);

    await shop.themeSwitch.click();

    await expect(shop.quantity(BACKPACK)).toHaveText('2');
    await expect(shop.cartSummary).toHaveText(/Cart: 2 items · \$99\.80/u);
  });
});

test.describe('theme with a dark system preference', () => {
  test.use({ colorScheme: 'dark' });

  test('the first visit starts in the dark theme', async ({ page }) => {
    const shop = await openCatalog(page);

    await expect(shop.themeSwitch).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('a saved choice wins over the system preference', async ({ page }) => {
    const shop = await openCatalog(page);
    await shop.themeSwitch.click();
    await expect(shop.themeSwitch).not.toBeChecked();

    await page.reload();

    await expect(shop.themeSwitch).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});
