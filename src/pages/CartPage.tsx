import { Link } from 'react-router';
import { CartLine } from '../components/CartLine';
import { CartTotals } from '../components/CartTotals';
import { ProductsGate } from '../components/ProductsGate';
import { useCartIds } from '../store/cartStore';
import { useProductsStore } from '../store/productsStore';

export function CartPage() {
  const ids = useCartIds();
  const products = useProductsStore((state) => state.products);

  if (ids.length === 0) {
    return (
      <>
        <h1 className="page-title">Your cart</h1>
        <p className="notice">Your cart is empty.</p>
        <Link to="/">Browse the products</Link>
      </>
    );
  }

  return (
    <>
      <h1 className="page-title">Your cart</h1>
      <ProductsGate>
        <ul className="cart-lines">
          {products
            .filter((product) => ids.includes(product.id))
            .map((product) => (
              <CartLine key={product.id} product={product} />
            ))}
        </ul>
        <CartTotals />
      </ProductsGate>
    </>
  );
}
