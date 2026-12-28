import { isRecord } from '../types';
import type { Product } from '../types';

export type Quantities = Readonly<Partial<Record<number, number>>>;

export const MAX_QUANTITY = 99;

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 0;
  }
  return Math.min(Math.max(Math.trunc(quantity), 0), MAX_QUANTITY);
}

export function quantityOf(quantities: Quantities, id: number): number {
  return quantities[id] ?? 0;
}

export function withQuantity(quantities: Quantities, id: number, quantity: number): Quantities {
  const next = clampQuantity(quantity);
  if (next === quantityOf(quantities, id)) {
    return quantities;
  }
  if (next === 0) {
    const { [id]: _removed, ...rest } = quantities;
    return rest;
  }
  return { ...quantities, [id]: next };
}

export function addOne(quantities: Quantities, id: number): Quantities {
  return withQuantity(quantities, id, quantityOf(quantities, id) + 1);
}

export function without(quantities: Quantities, id: number): Quantities {
  return withQuantity(quantities, id, 0);
}

export function cartIds(quantities: Quantities): number[] {
  return Object.keys(quantities).map(Number);
}

export function keepOnly(quantities: Quantities, ids: number[]): Quantities {
  const known = new Set(ids);
  const kept = cartIds(quantities).filter((id) => known.has(id));
  if (kept.length === cartIds(quantities).length) {
    return quantities;
  }
  return Object.fromEntries(kept.map((id) => [id, quantityOf(quantities, id)]));
}

export function sanitizeQuantities(value: unknown): Quantities {
  if (!isRecord(value)) {
    return {};
  }

  let quantities: Quantities = {};
  for (const [key, quantity] of Object.entries(value)) {
    const id = Number(key);
    if (Number.isInteger(id) && typeof quantity === 'number') {
      quantities = withQuantity(quantities, id, quantity);
    }
  }
  return quantities;
}

export function countItems(quantities: Quantities): number {
  let count = 0;
  for (const id of cartIds(quantities)) {
    count += quantityOf(quantities, id);
  }
  return count;
}

export function cartTotalCents(products: Product[], quantities: Quantities): number {
  let total = 0;
  for (const product of products) {
    total += product.priceCents * quantityOf(quantities, product.id);
  }
  return total;
}
