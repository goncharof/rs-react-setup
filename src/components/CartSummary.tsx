import { NavLink } from 'react-router';
import { cartTotalCents } from '../store/cart';
import { selectItemCount, useCartStore } from '../store/cartStore';
import { useProductsStore } from '../store/productsStore';
import { formatItemCount, formatPrice } from '../utils/format';

export function CartSummary() {
  const products = useProductsStore((state) => state.products);
  const loaded = useProductsStore((state) => state.status === 'success');
  const count = useCartStore(selectItemCount);
  const total = useCartStore((state) => cartTotalCents(products, state.quantities));
  const totalLabel = loaded || count === 0 ? formatPrice(total) : '…';

  return (
    <NavLink to="/cart" className="nav-link cart-summary">
      <span aria-hidden="true">🛒 </span>
      Cart: {formatItemCount(count)} · {totalLabel}
    </NavLink>
  );
}
