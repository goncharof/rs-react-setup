import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { isRecord } from '../types';
import { safeLocalStorage } from '../utils/storage';
import {
  addOne,
  cartIds,
  countItems,
  keepOnly,
  quantityOf,
  sanitizeQuantities,
  withQuantity,
  without,
} from './cart';
import type { Quantities } from './cart';

export interface CartState {
  quantities: Quantities;
  add: (id: number) => void;
  setQuantity: (id: number, quantity: number) => void;
  remove: (id: number) => void;
  keepOnly: (ids: number[]) => void;
}

export const CART_STORAGE_KEY = 'mini-shop:cart';

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      quantities: {},
      add: (id) => {
        set((state) => ({ quantities: addOne(state.quantities, id) }));
      },
      setQuantity: (id, quantity) => {
        set((state) => ({ quantities: withQuantity(state.quantities, id, quantity) }));
      },
      remove: (id) => {
        set((state) => ({ quantities: without(state.quantities, id) }));
      },
      keepOnly: (ids) => {
        set((state) => ({ quantities: keepOnly(state.quantities, ids) }));
      },
    }),
    {
      name: CART_STORAGE_KEY,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({ quantities: state.quantities }),
      merge: (persisted, current) => ({
        ...current,
        quantities: sanitizeQuantities(isRecord(persisted) ? persisted.quantities : undefined),
      }),
    },
  ),
);

export function selectItemCount(state: CartState): number {
  return countItems(state.quantities);
}

export function selectCartIds(state: CartState): number[] {
  return cartIds(state.quantities);
}

export function selectQuantity(id: number): (state: CartState) => number {
  return (state) => quantityOf(state.quantities, id);
}

export function useCartIds(): number[] {
  return useCartStore(useShallow(selectCartIds));
}
