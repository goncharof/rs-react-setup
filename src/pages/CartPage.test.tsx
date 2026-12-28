import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { products } from '../test/fixtures';
import { deferred, jsonResponse, mockProductsApi } from '../test/mockApi';
import { renderApp, renderCart } from '../test/renderApp';
import { button, cartSummary, cartTotals, link, pageTitle, productTitles } from '../test/screen';
import { seedCart } from '../test/stores';

describe('cart page — lines and totals', () => {
  it('lists the lines in catalog order with the totals', async () => {
    await renderCart({ 5: 1, 1: 2 });

    expect(productTitles()).toEqual(['Canvas Backpack', 'Desk Lamp']);
    expect(cartTotals()).toHaveTextContent('Items: 3');
    expect(cartTotals()).toHaveTextContent('Total: $134.79');
  });

  it('recalculates the totals when a quantity changes', async () => {
    const user = await renderCart({ 5: 1, 1: 2 });

    await user.click(button('Increase quantity of Desk Lamp'));

    expect(cartTotals()).toHaveTextContent('Items: 4');
    expect(cartTotals()).toHaveTextContent('Total: $169.78');
    expect(cartSummary()).toHaveAccessibleName('Cart: 4 items · $169.78');
  });

  it('drops a removed line and its amount', async () => {
    const user = await renderCart({ 5: 1, 1: 2 });

    await user.click(button('Remove Canvas Backpack from cart'));

    expect(productTitles()).toEqual(['Desk Lamp']);
    expect(cartTotals()).toHaveTextContent('Items: 1');
    expect(cartTotals()).toHaveTextContent('Total: $34.99');
  });

  it('shows the empty state after the last line is removed', async () => {
    const user = await renderCart({ 5: 1 });

    await user.click(button('Remove Desk Lamp from cart'));

    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Cart totals' })).not.toBeInTheDocument();
    expect(cartSummary()).toHaveAccessibleName('Cart: 0 items · $0.00');
  });
});

describe('cart page — empty cart', () => {
  it('shows the empty state without waiting for the products', () => {
    mockProductsApi(() => deferred<Response>().promise);
    renderApp('/cart');

    expect(pageTitle('Your cart')).toBeInTheDocument();
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('leads back to the catalog', async () => {
    const user = userEvent.setup();
    mockProductsApi();
    renderApp('/cart');

    await user.click(link('Browse the products'));

    expect(await screen.findByRole('heading', { name: 'Canvas Backpack' })).toBeInTheDocument();
  });
});

describe('cart page — saved cart', () => {
  it('waits for the products before showing the lines and the total', async () => {
    seedCart({ 1: 2 });
    const response = deferred<Response>();
    mockProductsApi(() => response.promise);
    renderApp('/cart');

    expect(screen.getByRole('status')).toHaveTextContent('Loading products…');
    expect(cartSummary()).toHaveAccessibleName('Cart: 2 items · …');

    response.resolve(jsonResponse(products));

    expect(await screen.findByRole('heading', { name: 'Canvas Backpack' })).toBeInTheDocument();
    expect(cartSummary()).toHaveAccessibleName('Cart: 2 items · $99.80');
  });

  it('forgets saved products that are not in the catalog any more', async () => {
    await renderCart({ 1: 1, 42: 3 });

    expect(productTitles()).toEqual(['Canvas Backpack']);
    expect(cartTotals()).toHaveTextContent('Items: 1');
    expect(cartSummary()).toHaveAccessibleName('Cart: 1 item · $49.90');
  });
});
