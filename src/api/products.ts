import { isRecord } from '../types';
import type { Product } from '../types';

const PRODUCTS_URL = `${import.meta.env.BASE_URL}products.json`;

const NETWORK_ERROR = 'Could not load the products. Check your connection and try again.';
const BAD_RESPONSE = 'The product list has an unexpected format. Please try again later.';
const UNKNOWN_ERROR = 'Something went wrong. Please try again.';

export function toErrorMessage(error: unknown): string {
  return error instanceof Error && error.message !== '' ? error.message : UNKNOWN_ERROR;
}

function parseProduct(value: unknown): Product {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.title !== 'string' ||
    typeof value.priceCents !== 'number'
  ) {
    throw new TypeError(BAD_RESPONSE);
  }

  return {
    id: value.id,
    title: value.title,
    category: typeof value.category === 'string' ? value.category : '',
    description: typeof value.description === 'string' ? value.description : '',
    priceCents: value.priceCents,
    emoji: typeof value.emoji === 'string' ? value.emoji : '',
  };
}

export async function fetchProducts(): Promise<Product[]> {
  let response: Response;
  try {
    response = await fetch(PRODUCTS_URL);
  } catch (error) {
    throw new Error(NETWORK_ERROR, { cause: error });
  }

  if (!response.ok) {
    throw new Error(
      `The product list could not be loaded (${response.status}). Please try again later.`,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    throw new TypeError(BAD_RESPONSE, { cause: error });
  }

  if (!Array.isArray(body)) {
    throw new TypeError(BAD_RESPONSE);
  }
  return body.map((item) => parseProduct(item));
}
