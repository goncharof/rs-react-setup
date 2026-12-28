import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export const BACKPACK = 'Canvas Backpack';
export const MUG = 'Ceramic Coffee Mug';

export const CART_STORAGE_KEY = 'mini-shop:cart';

export function shopOn(page: Page) {
  const item = (title: string): Locator =>
    page
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: title, exact: true }) });

  return {
    pageTitle: (name: string): Locator => page.getByRole('heading', { level: 1, name }),
    productsLink: page.getByRole('link', { name: 'Products', exact: true }),
    cartSummary: page.getByRole('link', { name: /^Cart:/u }),
    themeSwitch: page.getByRole('switch', { name: 'Dark theme' }),
    item,
    items: page.getByRole('main').getByRole('listitem'),
    addButton: (title: string): Locator =>
      page.getByRole('button', { name: `Add to cart: ${title}` }),
    inCartNote: (title: string): Locator => item(title).getByRole('status'),
    quantity: (title: string): Locator =>
      page.getByRole('status', { name: `Quantity of ${title}` }),
    increase: (title: string): Locator =>
      page.getByRole('button', { name: `Increase quantity of ${title}` }),
    decrease: (title: string): Locator =>
      page.getByRole('button', { name: `Decrease quantity of ${title}` }),
    remove: (title: string): Locator =>
      page.getByRole('button', { name: `Remove ${title} from cart` }),
    totals: page.getByRole('region', { name: 'Cart totals' }),
  };
}

export type Shop = ReturnType<typeof shopOn>;

export async function openShop(page: Page, path = '/'): Promise<Shop> {
  const shop = shopOn(page);
  await page.goto(path);
  await expect(shop.cartSummary).toBeVisible();
  return shop;
}

export async function openCatalog(page: Page): Promise<Shop> {
  const shop = await openShop(page);
  await expect(shop.item(BACKPACK)).toBeVisible();
  return shop;
}

export async function openCartWith(page: Page, titles: string[]): Promise<Shop> {
  const shop = await openCatalog(page);
  for (const title of titles) {
    await shop.addButton(title).click();
  }
  await shop.cartSummary.click();
  await expect(shop.pageTitle('Your cart')).toBeVisible();
  return shop;
}
