import { products } from '../test/fixtures';
import { jsonResponse, mockProductsApi } from '../test/mockApi';
import { fetchProducts, toErrorMessage } from './products';

const BAD_FORMAT = 'The product list has an unexpected format. Please try again later.';

describe('fetchProducts — success', () => {
  it('returns the products of the file', async () => {
    const fetchMock = mockProductsApi();

    await expect(fetchProducts()).resolves.toEqual(products);
    expect(fetchMock).toHaveBeenCalledWith('/products.json');
  });

  it('fills in the optional text fields', async () => {
    mockProductsApi(() => jsonResponse([{ id: 7, title: 'Pen', priceCents: 150 }]));

    await expect(fetchProducts()).resolves.toEqual([
      { id: 7, title: 'Pen', category: '', description: '', priceCents: 150, emoji: '' },
    ]);
  });
});

describe('fetchProducts — failures', () => {
  it('reports an HTTP error with its status', async () => {
    mockProductsApi(() => jsonResponse({}, 404));

    await expect(fetchProducts()).rejects.toThrow(
      'The product list could not be loaded (404). Please try again later.',
    );
  });

  it('reports a network failure', async () => {
    mockProductsApi(() => Promise.reject(new TypeError('Failed to fetch')));

    await expect(fetchProducts()).rejects.toThrow(
      'Could not load the products. Check your connection and try again.',
    );
  });

  it('reports a response that is not JSON', async () => {
    mockProductsApi(() => new Response('<!doctype html>'));

    await expect(fetchProducts()).rejects.toThrow(BAD_FORMAT);
  });

  it('reports a response that is not a list', async () => {
    mockProductsApi(() => jsonResponse({ products: [] }));

    await expect(fetchProducts()).rejects.toThrow(BAD_FORMAT);
  });

  it.each([
    ['a missing price', { id: 1, title: 'No price' }],
    ['a missing title', { id: 1, priceCents: 100 }],
    ['a text id', { id: 'one', title: 'Text id', priceCents: 100 }],
    ['an entry that is not an object', 'backpack'],
  ])('reports a product with %s', async (_case, item) => {
    mockProductsApi(() => jsonResponse([item]));

    await expect(fetchProducts()).rejects.toThrow(BAD_FORMAT);
  });
});

describe('toErrorMessage', () => {
  it('uses the message of an error', () => {
    expect(toErrorMessage(new Error('Disk is full'))).toBe('Disk is full');
  });

  it.each([
    ['a thrown string', 'boom'],
    ['an error without a message', new Error('')],
  ])('falls back to a general message for %s', (_case, thrown) => {
    expect(toErrorMessage(thrown)).toBe('Something went wrong. Please try again.');
  });
});
