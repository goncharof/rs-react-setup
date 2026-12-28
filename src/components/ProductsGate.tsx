import type { ReactNode } from 'react';
import { useProductsStore } from '../store/productsStore';
import { LoadingStatus } from './LoadingStatus';

export function ProductsGate({ children }: { children: ReactNode }) {
  const status = useProductsStore((state) => state.status);
  const error = useProductsStore((state) => state.error);
  const load = useProductsStore((state) => state.load);

  if (status === 'error') {
    return (
      <div className="notice notice--error">
        <p role="alert">{error}</p>
        <button
          type="button"
          className="button"
          onClick={() => {
            void load();
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (status !== 'success') {
    return <LoadingStatus label="Loading products…" />;
  }

  return children;
}
