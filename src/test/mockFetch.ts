import { vi } from 'vitest';

export const BERLIN = {
  id: 2950159,
  name: 'Berlin',
  latitude: 52.52437,
  longitude: 13.41053,
  country: 'Germany',
};

export function geocodingBody(...results: object[]): object {
  return { results };
}

export function forecastBody(temperature: number, code = 3): object {
  return { current: { temperature_2m: temperature, weather_code: code } };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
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

type Route = (url: URL) => Response | Promise<Response>;

interface Routes {
  geocoding?: Route;
  forecast?: Route;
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

function isGeocoding(url: URL): boolean {
  return url.hostname.startsWith('geocoding');
}

export function mockFetch(routes: Routes) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    const route = isGeocoding(url) ? routes.geocoding : routes.forecast;
    if (!route) {
      return Promise.reject(new Error(`Unexpected request in a test: ${url.href}`));
    }
    return abortable(Promise.resolve(route(url)), init?.signal);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function requestsTo(
  fetchMock: ReturnType<typeof mockFetch>,
  endpoint: 'geocoding' | 'forecast',
): URL[] {
  return fetchMock.mock.calls
    .map(([input]) => new URL(String(input)))
    .filter((url) => isGeocoding(url) === (endpoint === 'geocoding'));
}
