import { test, expect } from '@playwright/test';
import { BACKPACK, MUG, openCartWith, openCatalog } from './support/shop';

test.describe('adding to the cart', () => {
  test('the cart starts empty', async ({ page }) => {
    const shop = await openCatalog(page);

    await expect(shop.cartSummary).toHaveText(/Cart: 0 items · \$0\.00/u);
    await expect(shop.inCartNote(BACKPACK)).toBeEmpty();
  });

  test('every click adds one unit and updates the summary', async ({ page }) => {
    const shop = await openCatalog(page);

    await shop.addButton(BACKPACK).click();
    await expect(shop.cartSummary).toHaveText(/Cart: 1 item · \$49\.90/u);

    await shop.addButton(BACKPACK).click();
    await shop.addButton(MUG).click();

    await expect(shop.cartSummary).toHaveText(/Cart: 3 items · \$112\.30/u);
    await expect(shop.inCartNote(BACKPACK)).toHaveText('2 in cart');
    await expect(shop.inCartNote(MUG)).toHaveText('1 in cart');
  });

  test('the cart page lists the added products with the totals', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK, BACKPACK, MUG]);

    await expect(page).toHaveURL(/#\/cart$/u);
    await expect(shop.items).toHaveCount(2);
    await expect(shop.quantity(BACKPACK)).toHaveText('2');
    await expect(shop.item(BACKPACK)).toContainText('$99.80');
    await expect(shop.quantity(MUG)).toHaveText('1');
    await expect(shop.totals).toContainText('Items: 3');
    await expect(shop.totals).toContainText('Total: $112.30');
  });
});

test.describe('changing the cart', () => {
  test('changing a quantity recalculates the line, the totals and the summary', async ({
    page,
  }) => {
    const shop = await openCartWith(page, [BACKPACK, MUG]);

    await shop.increase(BACKPACK).click();
    await shop.increase(BACKPACK).click();

    await expect(shop.quantity(BACKPACK)).toHaveText('3');
    await expect(shop.item(BACKPACK)).toContainText('$149.70');
    await expect(shop.totals).toContainText('Items: 4');
    await expect(shop.totals).toContainText('Total: $162.20');
    await expect(shop.cartSummary).toHaveText(/Cart: 4 items · \$162\.20/u);

    await shop.decrease(BACKPACK).click();

    await expect(shop.quantity(BACKPACK)).toHaveText('2');
    await expect(shop.totals).toContainText('Total: $112.30');
  });

  test('a quantity cannot go below one', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK]);

    await expect(shop.decrease(BACKPACK)).toBeDisabled();

    await shop.increase(BACKPACK).click();

    await expect(shop.decrease(BACKPACK)).toBeEnabled();
  });
});

test.describe('removing from the cart', () => {
  test('removing a product takes its line and its amount away', async ({ page }) => {
    const shop = await openCartWith(page, [BACKPACK, MUG]);

    await shop.remove(BACKPACK).click();

    await expect(shop.items).toHaveCount(1);
    await expect(shop.item(MUG)).toBeVisible();
    await expect(shop.totals).toContainText('Total: $12.50');
    await expect(shop.cartSummary).toHaveText(/Cart: 1 item · \$12\.50/u);
  });

  test('removing the last product shows the empty cart', async ({ page }) => {
    const shop = await openCartWith(page, [MUG]);

    await shop.remove(MUG).click();

    await expect(page.getByText('Your cart is empty.')).toBeVisible();
    await expect(shop.totals).toBeHidden();
    await expect(shop.cartSummary).toHaveText(/Cart: 0 items · \$0\.00/u);
  });
});
