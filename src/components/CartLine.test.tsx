import { Profiler } from 'react';
import type { ProfilerOnRenderCallback } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MAX_QUANTITY } from '../store/cart';
import { useCartStore } from '../store/cartStore';
import { backpack, mug } from '../test/fixtures';
import { seedCart } from '../test/stores';
import type { Product } from '../types';
import { CartLine } from './CartLine';

function renderLines(items: Product[], onRender: ProfilerOnRenderCallback = vi.fn()) {
  return render(
    <ul>
      {items.map((product) => (
        <Profiler key={product.id} id={product.title} onRender={onRender}>
          <CartLine product={product} />
        </Profiler>
      ))}
    </ul>,
  );
}

function button(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

function quantity(): HTMLElement {
  return screen.getByRole('status', { name: 'Quantity of Canvas Backpack' });
}

describe('cart line — content', () => {
  it('shows the product, its unit price, quantity and line total', () => {
    seedCart({ 1: 2 });

    renderLines([backpack]);

    expect(screen.getByRole('heading', { name: 'Canvas Backpack' })).toBeInTheDocument();
    expect(screen.getByText('$49.90 each')).toBeInTheDocument();
    expect(quantity()).toHaveTextContent('2');
    expect(screen.getByText('$99.80')).toBeInTheDocument();
  });
});

describe('cart line — changing the quantity', () => {
  it('increases by one', async () => {
    const user = userEvent.setup();
    seedCart({ 1: 2 });
    renderLines([backpack]);

    await user.click(button('Increase quantity of Canvas Backpack'));

    expect(useCartStore.getState().quantities).toEqual({ 1: 3 });
    expect(quantity()).toHaveTextContent('3');
    expect(screen.getByText('$149.70')).toBeInTheDocument();
  });

  it('decreases by one', async () => {
    const user = userEvent.setup();
    seedCart({ 1: 3 });
    renderLines([backpack]);

    await user.click(button('Decrease quantity of Canvas Backpack'));

    expect(useCartStore.getState().quantities).toEqual({ 1: 2 });
    expect(quantity()).toHaveTextContent('2');
  });

  it('cannot go below one', () => {
    seedCart({ 1: 1 });

    renderLines([backpack]);

    expect(button('Decrease quantity of Canvas Backpack')).toBeDisabled();
    expect(button('Increase quantity of Canvas Backpack')).toBeEnabled();
  });

  it('cannot go above the maximum quantity', () => {
    seedCart({ 1: MAX_QUANTITY });

    renderLines([backpack]);

    expect(button('Increase quantity of Canvas Backpack')).toBeDisabled();
    expect(button('Decrease quantity of Canvas Backpack')).toBeEnabled();
  });
});

describe('cart line — removing', () => {
  it('takes the product out of the cart', async () => {
    const user = userEvent.setup();
    seedCart({ 1: 2, 3: 1 });
    renderLines([backpack, mug]);

    await user.click(button('Remove Canvas Backpack from cart'));

    expect(useCartStore.getState().quantities).toEqual({ 3: 1 });
  });
});

describe('cart line — partial updates', () => {
  it('re-renders only the line whose quantity changed', async () => {
    const user = userEvent.setup();
    const onRender = vi.fn<ProfilerOnRenderCallback>();
    seedCart({ 1: 2, 3: 1 });
    renderLines([backpack, mug], onRender);
    onRender.mockClear();

    await user.click(button('Increase quantity of Ceramic Coffee Mug'));

    expect(onRender.mock.calls.map(([id]) => id)).toEqual(['Ceramic Coffee Mug']);
  });
});
