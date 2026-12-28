import { ProductCard } from '../components/ProductCard';
import { ProductsGate } from '../components/ProductsGate';
import { useProductsStore } from '../store/productsStore';

export function CatalogPage() {
  const products = useProductsStore((state) => state.products);

  return (
    <>
      <h1 className="page-title">Products</h1>
      <ProductsGate>
        {products.length === 0 ? (
          <p className="notice">There are no products to show yet.</p>
        ) : (
          <ul className="products">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </ul>
        )}
      </ProductsGate>
    </>
  );
}
