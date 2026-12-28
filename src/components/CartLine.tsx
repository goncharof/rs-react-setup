import { selectQuantity, useCartStore } from '../store/cartStore';
import type { Product } from '../types';
import { formatPrice } from '../utils/format';
import { QuantityControl } from './QuantityControl';

export function CartLine({ product }: { product: Product }) {
  const quantity = useCartStore(selectQuantity(product.id));
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);

  return (
    <li className="cart-line">
      <span className="cart-line__picture" aria-hidden="true">
        {product.emoji}
      </span>
      <div className="cart-line__info">
        <h2 className="cart-line__title">{product.title}</h2>
        <p className="cart-line__price">{formatPrice(product.priceCents)} each</p>
      </div>
      <QuantityControl
        title={product.title}
        quantity={quantity}
        onChange={(next) => {
          setQuantity(product.id, next);
        }}
      />
      <p className="cart-line__total">{formatPrice(product.priceCents * quantity)}</p>
      <button
        type="button"
        className="button button--quiet"
        aria-label={`Remove ${product.title} from cart`}
        onClick={() => {
          remove(product.id);
        }}
      >
        Remove
      </button>
    </li>
  );
}
