import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { useCartStore } from '../store/cartStore';
import { products } from '../test/fixtures';
import { seedCart, seedProducts } from '../test/stores';
import { CartSummary } from './CartSummary';

function renderSummary() {
  render(
    <MemoryRouter>
      <CartSummary />
    </MemoryRouter>,
  );
  return screen.getByRole('link', { name: /^Cart:/u });
}

describe('cart summary', () => {
  it('shows an empty cart', () => {
    expect(renderSummary()).toHaveAccessibleName('Cart: 0 items · $0.00');
  });

  it('uses the singular for one item', () => {
    seedProducts(products);
    seedCart({ 3: 1 });

    expect(renderSummary()).toHaveAccessibleName('Cart: 1 item · $12.50');
  });

  it('shows the number of units and the total', () => {
    seedProducts(products);
    seedCart({ 1: 2, 3: 1 });

    expect(renderSummary()).toHaveAccessibleName('Cart: 3 items · $112.30');
  });

  it('holds the total back until the prices are known', () => {
    seedCart({ 1: 2 });

    expect(renderSummary()).toHaveAccessibleName('Cart: 2 items · …');
  });

  it('follows the cart', () => {
    seedProducts(products);
    const summary = renderSummary();

    act(() => {
      useCartStore.getState().add(1);
    });

    expect(summary).toHaveAccessibleName('Cart: 1 item · $49.90');
  });

  it('links to the cart page', () => {
    expect(renderSummary()).toHaveAttribute('href', '/cart');
  });
});
