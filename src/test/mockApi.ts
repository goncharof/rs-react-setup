import { vi } from 'vitest';

export function characterBody(id: number, name: string, overrides: object = {}): object {
  return {
    id,
    name,
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Male',
    origin: { name: 'Earth (C-137)', url: '' },
    location: { name: 'Citadel of Ricks', url: '' },
    image: `https://rickandmortyapi.com/api/character/avatar/${id}.jpeg`,
    episode: [
      'https://rickandmortyapi.com/api/episode/1',
      'https://rickandmortyapi.com/api/episode/2',
    ],
    ...overrides,
  };
}

export function pageBody(characters: object[], pages = 1): object {
  return { info: { count: characters.length, pages, next: null, prev: null }, results: characters };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function notFoundResponse(): Response {
  return jsonResponse({ error: 'There is nothing here' }, 404);
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

type Reply = Response | Promise<Response>;

interface Routes {
  list?: (params: URLSearchParams) => Reply;
  character?: (id: string) => Reply;
}

function abortable(reply: Promise<Response>, signal?: AbortSignal | null): Promise<Response> {
  if (!signal) {
    return reply;
  }
  return new Promise<Response>((resolve, reject) => {
    const abort = () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, { once: true });
    reply.then(resolve, reject);
  });
}

function characterIdOf(url: URL): string | undefined {
  return url.pathname.split('/character/')[1];
}

export function mockApi(routes: Routes) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    const id = characterIdOf(url);
    const reply = id === undefined ? routes.list?.(url.searchParams) : routes.character?.(id);
    if (reply === undefined) {
      return Promise.reject(new Error(`Unexpected request in a test: ${url.href}`));
    }
    return abortable(Promise.resolve(reply), init?.signal);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

type FetchMock = ReturnType<typeof mockApi>;

function requestedUrls(fetchMock: FetchMock): URL[] {
  return fetchMock.mock.calls.map(([input]) => new URL(String(input)));
}

export function listRequests(fetchMock: FetchMock): string[] {
  return requestedUrls(fetchMock)
    .filter((url) => characterIdOf(url) === undefined)
    .map((url) => url.search);
}

export function characterRequests(fetchMock: FetchMock): string[] {
  return requestedUrls(fetchMock).flatMap((url) => characterIdOf(url) ?? []);
}
