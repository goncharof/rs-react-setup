import { Profiler } from 'react';
import type { ProfilerOnRenderCallback } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MAX_QUANTITY } from '../store/cart';
import { useCartStore } from '../store/cartStore';
import { backpack, mug } from '../test/fixtures';
import { seedCart } from '../test/stores';
import type { Product } from '../types';
import { ProductCard } from './ProductCard';

function renderCards(items: Product[], onRender: ProfilerOnRenderCallback = vi.fn()) {
  return render(
    <ul>
      {items.map((product) => (
        <Profiler key={product.id} id={product.title} onRender={onRender}>
          <ProductCard product={product} />
        </Profiler>
      ))}
    </ul>,
  );
}

function addButton(product: Product): HTMLElement {
  return screen.getByRole('button', { name: `Add to cart: ${product.title}` });
}

describe('product card — content', () => {
  it('shows the title, category, description and price', () => {
    renderCards([backpack]);

    expect(screen.getByRole('heading', { name: 'Canvas Backpack' })).toBeInTheDocument();
    expect(screen.getByText('Bags')).toBeInTheDocument();
    expect(screen.getByText('A 20-litre everyday backpack.')).toBeInTheDocument();
    expect(screen.getByText('$49.90')).toBeInTheDocument();
  });

  it('says nothing about the cart while the product is not in it', () => {
    renderCards([backpack]);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(addButton(backpack)).toBeEnabled();
  });

  it('shows the quantity that is already in the cart', () => {
    seedCart({ 1: 3 });

    renderCards([backpack]);

    expect(screen.getByRole('status')).toHaveTextContent('3 in cart');
  });
});

describe('product card — adding to the cart', () => {
  it('adds one unit per click', async () => {
    const user = userEvent.setup();
    renderCards([backpack]);

    await user.click(addButton(backpack));
    await user.click(addButton(backpack));

    expect(useCartStore.getState().quantities).toEqual({ 1: 2 });
    expect(screen.getByRole('status')).toHaveTextContent('2 in cart');
  });

  it('adds the product of the card that was clicked', async () => {
    const user = userEvent.setup();
    renderCards([backpack, mug]);

    await user.click(addButton(mug));

    expect(useCartStore.getState().quantities).toEqual({ 3: 1 });
  });

  it('cannot go above the maximum quantity', () => {
    seedCart({ 1: MAX_QUANTITY });

    renderCards([backpack]);

    expect(addButton(backpack)).toBeDisabled();
  });
});

describe('product card — partial updates', () => {
  it('re-renders only the card whose quantity changed', async () => {
    const user = userEvent.setup();
    const onRender = vi.fn<ProfilerOnRenderCallback>();
    renderCards([backpack, mug], onRender);
    onRender.mockClear();

    await user.click(addButton(backpack));

    expect(onRender.mock.calls.map(([id]) => id)).toEqual(['Canvas Backpack']);
  });
});
