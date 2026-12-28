import type { Quantities } from '../store/cart';
import { useCartStore } from '../store/cartStore';
import { useProductsStore } from '../store/productsStore';
import type { Product } from '../types';

export function resetStores(): void {
  useCartStore.setState({ quantities: {} });
  useProductsStore.setState(useProductsStore.getInitialState(), true);
}

export function seedProducts(products: Product[]): void {
  useProductsStore.setState({ status: 'success', products, error: null });
}

export function seedCart(quantities: Quantities): void {
  useCartStore.setState({ quantities });
}
