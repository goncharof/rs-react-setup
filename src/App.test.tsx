import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { products } from './test/fixtures';
import { deferred, jsonResponse, mockProductsApi } from './test/mockApi';
import { renderApp, renderCart, renderCatalog } from './test/renderApp';
import {
  button,
  cartSummary,
  cartTotals,
  link,
  pageTitle,
  productTitles,
  themeSwitch,
} from './test/screen';
import { seedCart } from './test/stores';

describe('app — catalog', () => {
  it('shows a loading status until the products arrive', async () => {
    const response = deferred<Response>();
    mockProductsApi(() => response.promise);
    renderApp();

    expect(pageTitle('Products')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Loading products…');

    response.resolve(jsonResponse(products));

    expect(await screen.findByRole('heading', { name: 'Canvas Backpack' })).toBeInTheDocument();
    expect(screen.queryByText('Loading products…')).not.toBeInTheDocument();
  });

  it('lists every product of the catalog', async () => {
    await renderCatalog();

    expect(productTitles()).toEqual(['Canvas Backpack', 'Ceramic Coffee Mug', 'Desk Lamp']);
  });

  it('says so when the catalog is empty', async () => {
    mockProductsApi(() => jsonResponse([]));
    renderApp();

    expect(await screen.findByText('There are no products to show yet.')).toBeInTheDocument();
  });
});

describe('app — loading failure', () => {
  it('shows the error with a way to try again', async () => {
    mockProductsApi(() => jsonResponse({}, 503));
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The product list could not be loaded (503). Please try again later.',
    );
    expect(button('Try again')).toBeInTheDocument();
  });

  it('loads the products on the next attempt', async () => {
    const user = userEvent.setup();
    const fetchMock = mockProductsApi(() => jsonResponse({}, 503));
    renderApp();
    await screen.findByRole('alert');

    fetchMock.mockResolvedValue(jsonResponse(products));
    await user.click(button('Try again'));

    expect(await screen.findByRole('heading', { name: 'Desk Lamp' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error on the cart page when the cart has products', async () => {
    seedCart({ 1: 1 });
    mockProductsApi(() => jsonResponse({}, 503));
    renderApp('/cart');

    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded (503)');
  });
});

describe('app — cart summary', () => {
  it('starts with an empty cart', async () => {
    await renderCatalog();

    expect(cartSummary()).toHaveAccessibleName('Cart: 0 items · $0.00');
  });

  it('counts the units and the total as products are added', async () => {
    const { user } = await renderCatalog();

    await user.click(button('Add to cart: Canvas Backpack'));
    await user.click(button('Add to cart: Canvas Backpack'));
    await user.click(button('Add to cart: Ceramic Coffee Mug'));

    expect(cartSummary()).toHaveAccessibleName('Cart: 3 items · $112.30');
  });

  it('stays in the header on every page', async () => {
    const { user } = await renderCatalog();
    await user.click(button('Add to cart: Canvas Backpack'));

    await user.click(cartSummary());
    expect(pageTitle('Your cart')).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByRole('link', { name: /^Cart:/u })).toBe(
      cartSummary(),
    );
    expect(cartSummary()).toHaveAccessibleName('Cart: 1 item · $49.90');

    await user.click(link('Products'));
    expect(pageTitle('Products')).toBeInTheDocument();
    expect(cartSummary()).toHaveAccessibleName('Cart: 1 item · $49.90');
  });
});

describe('app — cart across navigation', () => {
  it('shows on the cart page what was added in the catalog', async () => {
    const { user } = await renderCatalog();
    await user.click(button('Add to cart: Canvas Backpack'));
    await user.click(button('Add to cart: Desk Lamp'));

    await user.click(cartSummary());

    expect(productTitles()).toEqual(['Canvas Backpack', 'Desk Lamp']);
    expect(cartTotals()).toHaveTextContent('Items: 2');
    expect(cartTotals()).toHaveTextContent('Total: $84.89');
  });

  it('shows in the catalog what was changed on the cart page', async () => {
    const user = await renderCart({ 1: 1 });
    await user.click(button('Increase quantity of Canvas Backpack'));

    await user.click(link('Products'));

    expect(screen.getByText('2 in cart')).toBeInTheDocument();
  });

  it('requests the products only once', async () => {
    const { user, fetchMock } = await renderCatalog();

    await user.click(cartSummary());
    await user.click(link('Products'));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('app — theme', () => {
  it('has the theme switch in the header, off by default', async () => {
    await renderCatalog();

    expect(within(screen.getByRole('banner')).getByRole('switch')).toBe(themeSwitch());
    expect(themeSwitch()).not.toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('switches the theme of the whole document', async () => {
    const { user } = await renderCatalog();

    await user.click(themeSwitch());

    expect(themeSwitch()).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('keeps the theme when moving between pages', async () => {
    const { user } = await renderCatalog();
    await user.click(themeSwitch());

    await user.click(cartSummary());

    expect(pageTitle('Your cart')).toBeInTheDocument();
    expect(themeSwitch()).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });
});

describe('app — routes', () => {
  it('marks the current page in the navigation', async () => {
    const { user } = await renderCatalog();

    expect(link('Products')).toHaveAttribute('aria-current', 'page');
    expect(cartSummary()).not.toHaveAttribute('aria-current');

    await user.click(cartSummary());

    expect(cartSummary()).toHaveAttribute('aria-current', 'page');
    expect(link('Products')).not.toHaveAttribute('aria-current');
  });

  it('shows a not-found page for an unknown address', async () => {
    const user = userEvent.setup();
    mockProductsApi();
    renderApp('/checkout');

    expect(pageTitle('Page not found')).toBeInTheDocument();
    expect(cartSummary()).toBeInTheDocument();

    await user.click(link('Back to the products'));

    expect(await screen.findByRole('heading', { name: 'Canvas Backpack' })).toBeInTheDocument();
  });

  it('leads home from the shop name', async () => {
    const user = await renderCart({ 1: 1 });

    await user.click(link('Mini-shop'));

    expect(pageTitle('Products')).toBeInTheDocument();
  });
});
