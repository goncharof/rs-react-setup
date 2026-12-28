import { create } from 'zustand';
import { fetchProducts, toErrorMessage } from '../api/products';
import type { Product } from '../types';
import { useCartStore } from './cartStore';

export interface ProductsState {
  status: 'idle' | 'loading' | 'success' | 'error';
  products: Product[];
  error: string | null;
  load: () => Promise<void>;
}

export const useProductsStore = create<ProductsState>()((set, get) => ({
  status: 'idle',
  products: [],
  error: null,
  load: async () => {
    const { status } = get();
    if (status === 'loading' || status === 'success') {
      return;
    }

    set({ status: 'loading', error: null });
    try {
      const products = await fetchProducts();
      set({ status: 'success', products });
      useCartStore.getState().keepOnly(products.map((product) => product.id));
    } catch (error) {
      set({ status: 'error', error: toErrorMessage(error) });
    }
  },
}));
