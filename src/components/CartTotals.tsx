import { cartTotalCents } from '../store/cart';
import { selectItemCount, useCartStore } from '../store/cartStore';
import { useProductsStore } from '../store/productsStore';
import { formatPrice } from '../utils/format';

export function CartTotals() {
  const products = useProductsStore((state) => state.products);
  const count = useCartStore(selectItemCount);
  const total = useCartStore((state) => cartTotalCents(products, state.quantities));

  return (
    <section className="totals" aria-label="Cart totals">
      <p className="totals__row">
        Items: <strong>{count}</strong>
      </p>
      <p className="totals__row totals__row--total">
        Total: <strong>{formatPrice(total)}</strong>
      </p>
    </section>
  );
}
