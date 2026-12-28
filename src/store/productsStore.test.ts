import { products } from '../test/fixtures';
import { deferred, jsonResponse, mockProductsApi } from '../test/mockApi';
import { seedCart } from '../test/stores';
import { useCartStore } from './cartStore';
import { useProductsStore } from './productsStore';

function catalog() {
  return useProductsStore.getState();
}

describe('products store — loading', () => {
  it('starts idle without products', () => {
    expect(catalog()).toMatchObject({ status: 'idle', products: [], error: null });
  });

  it('is loading until the response arrives', async () => {
    const response = deferred<Response>();
    mockProductsApi(() => response.promise);

    const loading = catalog().load();
    expect(catalog()).toMatchObject({ status: 'loading', products: [], error: null });

    response.resolve(jsonResponse(products));
    await loading;
    expect(catalog()).toMatchObject({ status: 'success', products, error: null });
  });

  it('requests the product file once, however often load is called', async () => {
    const fetchMock = mockProductsApi();

    await Promise.all([catalog().load(), catalog().load()]);
    await catalog().load();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/products.json');
  });
});

describe('products store — failures', () => {
  it('keeps the error message', async () => {
    mockProductsApi(() => jsonResponse({}, 500));

    await catalog().load();

    expect(catalog()).toMatchObject({
      status: 'error',
      products: [],
      error: 'The product list could not be loaded (500). Please try again later.',
    });
  });

  it('loads again after a failure and clears the error', async () => {
    const fetchMock = mockProductsApi(() => jsonResponse({}, 500));
    await catalog().load();

    fetchMock.mockResolvedValue(jsonResponse(products));
    await catalog().load();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(catalog()).toMatchObject({ status: 'success', products, error: null });
  });
});

describe('products store — cart clean-up', () => {
  it('removes cart entries for products that are not in the catalog', async () => {
    seedCart({ 1: 2, 42: 1 });
    mockProductsApi();

    await catalog().load();

    expect(useCartStore.getState().quantities).toEqual({ 1: 2 });
  });

  it('leaves the cart alone when loading fails', async () => {
    seedCart({ 1: 2, 42: 1 });
    mockProductsApi(() => jsonResponse({}, 500));

    await catalog().load();

    expect(useCartStore.getState().quantities).toEqual({ 1: 2, 42: 1 });
  });
});
