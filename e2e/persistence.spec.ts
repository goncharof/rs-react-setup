import { test, expect } from '@playwright/test';
import { BACKPACK, CART_STORAGE_KEY, MUG, openCartWith, openCatalog } from './support/shop';

test.describe('cart across navigation', () => {
  test('the cart stays as it is when moving between the pages', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK, BACKPACK, MUG]);
    await expect(shop.cartSummary).toHaveText(/Cart: 3 items · \$112\.30/u);

    await shop.productsLink.click();

    await expect(shop.pageTitle('Products')).toBeVisible();
    await expect(shop.cartSummary).toHaveText(/Cart: 3 items · \$112\.30/u);
    await expect(shop.inCartNote(BACKPACK)).toHaveText('2 in cart');

    await shop.cartSummary.click();

    await expect(shop.quantity(BACKPACK)).toHaveText('2');
    await expect(shop.totals).toContainText('Total: $112.30');
  });

  test('a change made on the cart page shows in the catalog', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK]);

    await shop.increase(BACKPACK).click();
    await shop.productsLink.click();

    await expect(shop.inCartNote(BACKPACK)).toHaveText('2 in cart');
  });

  test('the cart stays as it is with the browser back and forward buttons', async ({ page }) => {
    const shop = await openCartWith(page, [MUG]);

    await page.goBack();
    await expect(shop.pageTitle('Products')).toBeVisible();
    await expect(shop.inCartNote(MUG)).toHaveText('1 in cart');

    await page.goForward();
    await expect(shop.pageTitle('Your cart')).toBeVisible();
    await expect(shop.quantity(MUG)).toHaveText('1');
  });
});

test.describe('cart across reloads', () => {
  test('the catalog shows the saved cart after a reload', async ({ page }) => {
    const shop = await openCatalog(page);
    await shop.addButton(BACKPACK).click();
    await shop.addButton(BACKPACK).click();
    await shop.addButton(MUG).click();

    await page.reload();

    await expect(shop.cartSummary).toHaveText(/Cart: 3 items · \$112\.30/u);
    await expect(shop.inCartNote(BACKPACK)).toHaveText('2 in cart');
  });

  test('the cart page shows the saved cart after a reload', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK, MUG]);
    await shop.increase(MUG).click();

    await page.reload();

    await expect(shop.pageTitle('Your cart')).toBeVisible();
    await expect(shop.items).toHaveCount(2);
    await expect(shop.quantity(MUG)).toHaveText('2');
    await expect(shop.totals).toContainText('Total: $74.90');
  });

  test('the cart is kept in localStorage as quantities by product id', async ({ page }) => {
    const shop = await openCatalog(page);
    await shop.addButton(BACKPACK).click();
    await shop.addButton(BACKPACK).click();

    const saved = await page.evaluate((key) => localStorage.getItem(key), CART_STORAGE_KEY);

    expect(JSON.parse(saved ?? 'null')).toEqual({ state: { quantities: { 1: 2 } }, version: 0 });
  });
});
