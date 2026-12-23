import type { CatalogQuery } from '../routing/catalogUrl';
import { isRecord } from '../types';
import type { Character, CharacterPage } from '../types';

const API_URL = 'https://rickandmortyapi.com/api/character';

const NETWORK_ERROR = 'Could not reach the character service. Check your connection and try again.';
const BAD_RESPONSE =
  'The character service returned an unexpected response. Please try again later.';
const UNKNOWN_ERROR = 'Something went wrong. Please try again.';

const NOT_FOUND = Symbol('not found');
const EMPTY_PAGE: CharacterPage = { characters: [], totalPages: 0, totalCount: 0 };

export function toErrorMessage(error: unknown): string {
  return error instanceof Error && error.message !== '' ? error.message : UNKNOWN_ERROR;
}

export function characterPageUrl({ page, search }: CatalogQuery): string {
  const url = new URL(API_URL);
  url.searchParams.set('page', String(page));
  if (search !== '') {
    url.searchParams.set('name', search);
  }
  return url.href;
}

export function characterUrl(id: string): string {
  return `${API_URL}/${id}`;
}

async function requestJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    throw new Error(NETWORK_ERROR, { cause: error });
  }

  if (response.status === 404) {
    return NOT_FOUND;
  }
  if (!response.ok) {
    throw new Error(
      `The character service responded with an error (${response.status}). Please try again later.`,
    );
  }

  try {
    const body: unknown = await response.json();
    return body;
  } catch (error) {
    throw new Error(BAD_RESPONSE, { cause: error });
  }
}

function readText(value: unknown): string {
  return typeof value === 'string' && value !== '' ? value : 'unknown';
}

function readPlaceName(value: unknown): string {
  return isRecord(value) ? readText(value.name) : 'unknown';
}

function parseCharacter(value: unknown): Character {
  if (!isRecord(value) || typeof value.id !== 'number' || typeof value.name !== 'string') {
    throw new Error(BAD_RESPONSE);
  }

  return {
    id: value.id,
    name: value.name,
    status: readText(value.status),
    species: readText(value.species),
    gender: readText(value.gender),
    origin: readPlaceName(value.origin),
    location: readPlaceName(value.location),
    image: typeof value.image === 'string' ? value.image : '',
    episodeCount: Array.isArray(value.episode) ? value.episode.length : 0,
  };
}

export async function fetchCharacterPage(
  url: string,
  signal?: AbortSignal,
): Promise<CharacterPage> {
  const data = await requestJson(url, signal);
  if (data === NOT_FOUND) {
    return EMPTY_PAGE;
  }

  const info: unknown = isRecord(data) ? data.info : undefined;
  const results: unknown = isRecord(data) ? data.results : undefined;
  if (
    !isRecord(info) ||
    typeof info.pages !== 'number' ||
    typeof info.count !== 'number' ||
    !Array.isArray(results)
  ) {
    throw new Error(BAD_RESPONSE);
  }

  return {
    characters: results.map((item) => parseCharacter(item)),
    totalPages: info.pages,
    totalCount: info.count,
  };
}

export async function fetchCharacter(url: string, signal?: AbortSignal): Promise<Character | null> {
  const data = await requestJson(url, signal);
  return data === NOT_FOUND ? null : parseCharacter(data);
}
