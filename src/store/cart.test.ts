import { products } from '../test/fixtures';
import {
  MAX_QUANTITY,
  addOne,
  cartIds,
  cartTotalCents,
  countItems,
  keepOnly,
  quantityOf,
  sanitizeQuantities,
  withQuantity,
  without,
} from './cart';

describe('cart quantities — adding', () => {
  it('puts a product into an empty cart with quantity 1', () => {
    expect(addOne({}, 1)).toEqual({ 1: 1 });
  });

  it('increments the quantity of a product that is already there', () => {
    expect(addOne({ 1: 1, 3: 4 }, 1)).toEqual({ 1: 2, 3: 4 });
  });

  it('stops at the maximum quantity', () => {
    const full = { 1: MAX_QUANTITY };

    expect(addOne(full, 1)).toBe(full);
  });

  it('returns a new object and leaves the given one untouched', () => {
    const before = Object.freeze({ 1: 1 });

    const after = addOne(before, 1);

    expect(after).not.toBe(before);
    expect(before).toEqual({ 1: 1 });
  });
});

describe('cart quantities — changing', () => {
  it('sets the quantity of a product', () => {
    expect(withQuantity({ 1: 1 }, 1, 5)).toEqual({ 1: 5 });
  });

  it('adds a product that was not in the cart', () => {
    expect(withQuantity({ 1: 1 }, 3, 2)).toEqual({ 1: 1, 3: 2 });
  });

  it('removes the product when the quantity drops to zero or below', () => {
    expect(withQuantity({ 1: 2, 3: 1 }, 1, 0)).toEqual({ 3: 1 });
    expect(withQuantity({ 1: 2 }, 1, -4)).toEqual({});
    expect(withQuantity({ 1: 2 }, 1, Number.NaN)).toEqual({});
  });

  it('keeps whole numbers within the allowed range', () => {
    expect(withQuantity({}, 1, 2.9)).toEqual({ 1: 2 });
    expect(withQuantity({}, 1, 500)).toEqual({ 1: MAX_QUANTITY });
  });

  it('returns the same object when nothing changes', () => {
    const quantities = { 1: 2 };

    expect(withQuantity(quantities, 1, 2)).toBe(quantities);
    expect(withQuantity(quantities, 3, 0)).toBe(quantities);
  });

  it('does not modify the object it was given', () => {
    const before = Object.freeze({ 1: 2, 3: 1 });

    withQuantity(before, 1, 7);
    withQuantity(before, 3, 0);

    expect(before).toEqual({ 1: 2, 3: 1 });
  });
});

describe('cart quantities — removing', () => {
  it('removes only the given product', () => {
    expect(without({ 1: 2, 3: 1 }, 1)).toEqual({ 3: 1 });
  });

  it('returns the same object when the product is not in the cart', () => {
    const quantities = { 1: 2 };

    expect(without(quantities, 3)).toBe(quantities);
  });

  it('drops products that are not in the catalog', () => {
    expect(keepOnly({ 1: 2, 3: 1, 42: 7 }, [1, 3, 5])).toEqual({ 1: 2, 3: 1 });
  });

  it('returns the same object when every product is in the catalog', () => {
    const quantities = Object.freeze({ 1: 2, 3: 1 });

    expect(keepOnly(quantities, [1, 3, 5])).toBe(quantities);
  });
});

describe('cart quantities — derived values', () => {
  it('reads the quantity of a product, zero when it is absent', () => {
    expect(quantityOf({ 1: 2 }, 1)).toBe(2);
    expect(quantityOf({ 1: 2 }, 3)).toBe(0);
  });

  it('lists the product ids in ascending order', () => {
    expect(cartIds({ 5: 1, 1: 2 })).toEqual([1, 5]);
  });

  it('counts units, not lines', () => {
    expect(countItems({})).toBe(0);
    expect(countItems({ 1: 2, 3: 1 })).toBe(3);
  });

  it('sums price times quantity', () => {
    expect(cartTotalCents(products, {})).toBe(0);
    expect(cartTotalCents(products, { 1: 2, 3: 1 })).toBe(11_230);
  });

  it('leaves products it has no price for out of the total', () => {
    expect(cartTotalCents(products, { 3: 1, 42: 9 })).toBe(1250);
  });
});

describe('cart quantities — reading saved data', () => {
  it('accepts a record of quantities by product id', () => {
    expect(sanitizeQuantities({ '1': 2, '3': 1 })).toEqual({ 1: 2, 3: 1 });
  });

  it.each([null, undefined, 'text', 7, true])('returns an empty cart for %j', (value) => {
    expect(sanitizeQuantities(value)).toEqual({});
  });

  it('drops entries that are not quantities of numeric ids', () => {
    const saved = { 1: 0, 2: -1, 3: 'two', abc: 4, 4: null, 5: 2.5, 6: 1000 };

    expect(sanitizeQuantities(saved)).toEqual({ 5: 2, 6: MAX_QUANTITY });
  });
});
