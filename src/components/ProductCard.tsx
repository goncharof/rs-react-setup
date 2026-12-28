import { MAX_QUANTITY } from '../store/cart';
import { selectQuantity, useCartStore } from '../store/cartStore';
import type { Product } from '../types';
import { formatPrice } from '../utils/format';

export function ProductCard({ product }: { product: Product }) {
  const quantity = useCartStore(selectQuantity(product.id));
  const add = useCartStore((state) => state.add);

  return (
    <li className="product">
      <span className="product__picture" aria-hidden="true">
        {product.emoji}
      </span>
      <p className="product__category">{product.category}</p>
      <h2 className="product__title">{product.title}</h2>
      <p className="product__description">{product.description}</p>
      <p className="product__price">{formatPrice(product.priceCents)}</p>
      <div className="product__actions">
        <button
          type="button"
          className="button"
          aria-label={`Add to cart: ${product.title}`}
          disabled={quantity >= MAX_QUANTITY}
          onClick={() => {
            add(product.id);
          }}
        >
          Add to cart
        </button>
        <output className="product__in-cart">{quantity > 0 ? `${quantity} in cart` : ''}</output>
      </div>
    </li>
  );
}
