import { act, renderHook } from '@testing-library/react';
import { seedCart } from '../test/stores';
import {
  CART_STORAGE_KEY,
  selectCartIds,
  selectItemCount,
  selectQuantity,
  useCartIds,
  useCartStore,
} from './cartStore';

function cart() {
  return useCartStore.getState();
}

function savedCart(): unknown {
  const raw = localStorage.getItem(CART_STORAGE_KEY);
  return raw === null ? null : JSON.parse(raw);
}

function saveCart(state: unknown): void {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ state, version: 0 }));
}

function renderCartIds() {
  const renders = vi.fn();
  const { result } = renderHook(() => {
    renders();
    return useCartIds();
  });
  return { result, renders };
}

async function reloadStore() {
  vi.resetModules();
  const fresh = await import('./cartStore');
  return fresh.useCartStore;
}

describe('cart store — actions', () => {
  it('starts empty', () => {
    expect(cart().quantities).toEqual({});
  });

  it('adds products one unit at a time', () => {
    cart().add(1);
    cart().add(1);
    cart().add(3);

    expect(cart().quantities).toEqual({ 1: 2, 3: 1 });
  });

  it('sets a quantity', () => {
    seedCart({ 1: 2, 3: 1 });

    cart().setQuantity(1, 5);

    expect(cart().quantities).toEqual({ 1: 5, 3: 1 });
  });

  it('removes the product when its quantity is set to zero', () => {
    seedCart({ 1: 2, 3: 1 });

    cart().setQuantity(3, 0);

    expect(cart().quantities).toEqual({ 1: 2 });
  });

  it('removes a product', () => {
    seedCart({ 1: 2, 3: 1 });

    cart().remove(1);

    expect(cart().quantities).toEqual({ 3: 1 });
  });

  it('keeps only the products of the catalog', () => {
    seedCart({ 1: 2, 42: 1 });

    cart().keepOnly([1, 3]);

    expect(cart().quantities).toEqual({ 1: 2 });
  });
});

describe('cart store — immutable updates', () => {
  it('replaces the quantities object instead of changing it', () => {
    const before = Object.freeze({ 1: 1 });
    seedCart(before);

    cart().add(1);
    cart().setQuantity(3, 4);
    cart().remove(1);

    expect(cart().quantities).toEqual({ 3: 4 });
    expect(before).toEqual({ 1: 1 });
  });

  it('keeps the same quantities object when an action changes nothing', () => {
    seedCart({ 1: 2 });
    const before = cart().quantities;

    cart().setQuantity(1, 2);
    cart().remove(3);

    expect(cart().quantities).toBe(before);
  });
});

describe('cart store — selectors', () => {
  beforeEach(() => {
    seedCart({ 1: 2, 3: 1 });
  });

  it('counts all units', () => {
    expect(selectItemCount(cart())).toBe(3);
  });

  it('reads the quantity of one product', () => {
    expect(selectQuantity(1)(cart())).toBe(2);
    expect(selectQuantity(5)(cart())).toBe(0);
  });

  it('lists the ids of the products in the cart', () => {
    expect(selectCartIds(cart())).toEqual([1, 3]);
  });
});

describe('cart store — useCartIds', () => {
  it('returns the ids of the products in the cart', () => {
    seedCart({ 1: 2, 3: 1 });

    expect(renderCartIds().result.current).toEqual([1, 3]);
  });

  it('does not re-render when only a quantity changes', () => {
    seedCart({ 1: 2, 3: 1 });
    const { result, renders } = renderCartIds();

    act(() => {
      cart().setQuantity(1, 5);
      cart().add(3);
    });

    expect(renders).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual([1, 3]);
  });

  it('re-renders when a product enters or leaves the cart', () => {
    seedCart({ 1: 2 });
    const { result, renders } = renderCartIds();

    act(() => {
      cart().add(3);
    });
    expect(result.current).toEqual([1, 3]);

    act(() => {
      cart().remove(1);
    });
    expect(result.current).toEqual([3]);
    expect(renders).toHaveBeenCalledTimes(3);
  });
});

describe('cart store — saving', () => {
  it('writes the quantities to localStorage on every change', () => {
    cart().add(1);
    expect(savedCart()).toEqual({ state: { quantities: { 1: 1 } }, version: 0 });

    cart().setQuantity(1, 4);
    expect(savedCart()).toEqual({ state: { quantities: { 1: 4 } }, version: 0 });

    cart().remove(1);
    expect(savedCart()).toEqual({ state: { quantities: {} }, version: 0 });
  });

  it('keeps working when localStorage rejects the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });

    cart().add(1);

    expect(cart().quantities).toEqual({ 1: 1 });
  });
});

describe('cart store — restoring after a reload', () => {
  it('starts with the cart that was saved', async () => {
    cart().add(1);
    cart().add(1);
    cart().add(3);

    const reloaded = await reloadStore();

    expect(reloaded.getState().quantities).toEqual({ 1: 2, 3: 1 });
  });

  it('starts empty when nothing was saved', async () => {
    const reloaded = await reloadStore();

    expect(reloaded.getState().quantities).toEqual({});
  });
});

describe('cart store — damaged saved data', () => {
  it('starts empty when the saved value is not valid JSON', async () => {
    localStorage.setItem(CART_STORAGE_KEY, '{broken');

    const reloaded = await reloadStore();

    expect(reloaded.getState().quantities).toEqual({});
  });

  it.each(['oops', null, { quantities: [1, 2] }, {}])(
    'starts empty when the saved state is %j',
    async (state) => {
      saveCart(state);

      const reloaded = await reloadStore();

      expect(reloaded.getState().quantities).toEqual({});
    },
  );

  it('drops saved entries that are not valid quantities', async () => {
    saveCart({ quantities: { 1: 2, 3: -5, abc: 1, 5: 'many' } });

    const reloaded = await reloadStore();

    expect(reloaded.getState().quantities).toEqual({ 1: 2 });
  });

  it('starts empty when localStorage cannot be read', async () => {
    saveCart({ quantities: { 1: 2 } });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access is denied.', 'SecurityError');
    });

    const reloaded = await reloadStore();

    expect(reloaded.getState().quantities).toEqual({});
  });
});
