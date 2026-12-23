export interface CatalogQuery {
  page: number;
  search: string;
}

const POSITIVE_INTEGER = /^[1-9]\d*$/u;

export function isPositiveInteger(value: string): boolean {
  return POSITIVE_INTEGER.test(value) && Number.isSafeInteger(Number(value));
}

export function parseCatalogQuery(params: URLSearchParams): CatalogQuery {
  const page = params.get('page') ?? '';
  const search = params.get('search') ?? '';

  return {
    page: isPositiveInteger(page) ? Number(page) : 1,
    search: search.trim(),
  };
}

export function toCatalogParams({ page, search }: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams({ page: String(page) });
  if (search !== '') {
    params.set('search', search);
  }
  return params;
}

export function toCatalogSearch(query: CatalogQuery): string {
  return `?${toCatalogParams(query).toString()}`;
}

export function characterPath(id: number): string {
  return `/character/${id}`;
}
