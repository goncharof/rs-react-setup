import type { Locator, Page, Route } from '@playwright/test';

const API_ORIGIN = 'https://rickandmortyapi.com';
const LIST_REQUEST = /\/api\/character\?/u;
const DETAILS_REQUEST = /\/api\/character\/\d+$/u;
const AVATAR_REQUEST = /\/api\/character\/avatar\//u;

const PAGE_SIZE = 20;
const NAMES = ['Rick', 'Morty', 'Summer', 'Beth', 'Jerry'];
const AVATAR =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="#9aa5b8"/></svg>';

function toCharacter(id: number) {
  return {
    id,
    name: `${NAMES[(id - 1) % NAMES.length]} ${id}`,
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Female',
    origin: { name: 'Earth (C-137)', url: '' },
    location: { name: 'Citadel of Ricks', url: '' },
    image: `${API_ORIGIN}/api/character/avatar/${id}.jpeg`,
    episode: [`${API_ORIGIN}/api/episode/1`, `${API_ORIGIN}/api/episode/2`],
  };
}

const CHARACTERS = Array.from({ length: 45 }, (_item, index) => toCharacter(index + 1));

function fulfillJson(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(body),
  });
}

function fulfillList(route: Route) {
  const params = new URL(route.request().url()).searchParams;
  const page = Number(params.get('page') ?? '1');
  const name = (params.get('name') ?? '').toLowerCase();

  const matches = CHARACTERS.filter((character) => character.name.toLowerCase().includes(name));
  const results = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  if (results.length === 0) {
    return fulfillJson(route, { error: 'There is nothing here' }, 404);
  }

  const pages = Math.ceil(matches.length / PAGE_SIZE);
  return fulfillJson(route, { info: { count: matches.length, pages }, results });
}

function fulfillDetails(route: Route) {
  const id = Number(new URL(route.request().url()).pathname.split('/').at(-1));
  const character = CHARACTERS.find((candidate) => candidate.id === id);

  return character
    ? fulfillJson(route, character)
    : fulfillJson(route, { error: 'Character not found' }, 404);
}

export async function mockApi(page: Page): Promise<void> {
  await page.route(`${API_ORIGIN}/**`, (route) => route.abort());
  await page.route(AVATAR_REQUEST, (route) =>
    route.fulfill({ status: 200, contentType: 'image/svg+xml', body: AVATAR }),
  );
  await page.route(LIST_REQUEST, fulfillList);
  await page.route(DETAILS_REQUEST, fulfillDetails);
}

export async function holdDetails(page: Page): Promise<() => void> {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route(DETAILS_REQUEST, async (route) => {
    await released;
    await route.fallback();
  });

  return release;
}

export interface Catalog {
  searchBox: Locator;
  searchButton: Locator;
  cards: Locator;
  pagination: Locator;
  next: Locator;
  previous: Locator;
  details: Locator;
  closeDetails: Locator;
  card: (name: string) => Locator;
}

export function catalogOn(page: Page): Catalog {
  const list = page.getByRole('region', { name: 'Characters' });
  const pagination = page.getByRole('navigation', { name: 'Pagination' });
  const details = page.getByRole('complementary', { name: 'Character details' });

  return {
    searchBox: list.getByRole('searchbox', { name: 'Search by name' }),
    searchButton: list.getByRole('button', { name: 'Search' }),
    cards: list.getByRole('listitem'),
    pagination,
    next: pagination.getByRole('link', { name: 'Next' }),
    previous: pagination.getByRole('link', { name: 'Previous' }),
    details,
    closeDetails: details.getByRole('button', { name: 'Close' }),
    card: (name) =>
      list
        .getByRole('listitem')
        .filter({ has: page.getByText(name, { exact: true }) })
        .getByRole('link'),
  };
}

export async function openCatalog(page: Page, url = '/'): Promise<Catalog> {
  await mockApi(page);
  await page.goto(url);
  return catalogOn(page);
}
