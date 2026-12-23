import {
  characterPath,
  isPositiveInteger,
  parseCatalogQuery,
  toCatalogParams,
  toCatalogSearch,
} from './catalogUrl';

describe('parseCatalogQuery', () => {
  it.each([
    ['', { page: 1, search: '' }],
    ['page=3', { page: 3, search: '' }],
    ['page=2&search=rick', { page: 2, search: 'rick' }],
    ['search=morty&page=4', { page: 4, search: 'morty' }],
    ['search=%20rick%20sanchez%20', { page: 1, search: 'rick sanchez' }],
    ['page=2&search=', { page: 2, search: '' }],
  ])('reads "%s"', (search, expected) => {
    expect(parseCatalogQuery(new URLSearchParams(search))).toEqual(expected);
  });

  it.each(['0', '-2', '1.5', 'abc', '007', '', '99999999999999999999'])(
    'falls back to page 1 for page=%s',
    (page) => {
      expect(parseCatalogQuery(new URLSearchParams({ page })).page).toBe(1);
    },
  );
});

describe('toCatalogSearch', () => {
  it('always includes the page', () => {
    expect(toCatalogSearch({ page: 1, search: '' })).toBe('?page=1');
  });

  it('adds the search only when it is not empty', () => {
    expect(toCatalogSearch({ page: 2, search: 'rick' })).toBe('?page=2&search=rick');
  });

  it('survives a round trip through the URL', () => {
    const query = { page: 5, search: 'rick & morty' };

    expect(parseCatalogQuery(new URLSearchParams(toCatalogSearch(query)))).toEqual(query);
  });
});

describe('toCatalogParams', () => {
  it('builds the same parameters as the search string', () => {
    const query = { page: 3, search: 'summer' };

    expect(`?${toCatalogParams(query).toString()}`).toBe(toCatalogSearch(query));
  });
});

describe('isPositiveInteger', () => {
  it.each(['1', '7', '826'])('accepts %s', (value) => {
    expect(isPositiveInteger(value)).toBe(true);
  });

  it.each(['', '0', '-1', '1.5', 'abc', '7abc', '01'])('rejects "%s"', (value) => {
    expect(isPositiveInteger(value)).toBe(false);
  });
});

describe('characterPath', () => {
  it('builds the details path for a character', () => {
    expect(characterPath(7)).toBe('/character/7');
  });
});
