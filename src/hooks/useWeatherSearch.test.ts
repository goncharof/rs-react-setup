import { act, renderHook, waitFor } from '@testing-library/react';
import {
  BERLIN,
  deferred,
  forecastBody,
  geocodingBody,
  jsonResponse,
  mockFetch,
  requestsTo,
} from '../test/mockFetch';
import { useWeatherSearch } from './useWeatherSearch';

const PARIS = { id: 2988507, name: 'Paris', latitude: 48.85, longitude: 2.35, country: 'France' };

function renderSearch() {
  const hook = renderHook(() => useWeatherSearch());
  const search = (city: string) => {
    act(() => {
      hook.result.current.search(city, 'metric');
    });
  };
  return { ...hook, search };
}

function signalOf(fetchMock: ReturnType<typeof mockFetch>, call: number) {
  return fetchMock.mock.calls[call]?.[1]?.signal;
}

describe('useWeatherSearch', () => {
  it('is idle and makes no request until a search starts', () => {
    const fetchMock = mockFetch({});

    const { result } = renderSearch();

    expect(result.current.state).toEqual({ status: 'idle' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('goes from loading to the result', async () => {
    mockFetch({
      geocoding: () => jsonResponse(geocodingBody(BERLIN)),
      forecast: () => jsonResponse(forecastBody(21, 1)),
    });
    const { result, search } = renderSearch();

    search('Berlin');

    expect(result.current.state).toEqual({ status: 'loading', city: 'Berlin' });
    await waitFor(() => {
      expect(result.current.state).toMatchObject({
        status: 'success',
        result: { name: 'Berlin, Germany', units: 'metric', weather: { tempC: 21, code: 1 } },
      });
    });
  });

  it('goes from loading to a readable error', async () => {
    mockFetch({ geocoding: () => jsonResponse(geocodingBody()) });
    const { result, search } = renderSearch();

    search('Qwertyville');

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        error: 'No location found for "Qwertyville". Check the spelling and try again.',
      });
    });
  });
});

describe('useWeatherSearch — repeated search', () => {
  it('fetches again when the same city is searched twice', async () => {
    const fetchMock = mockFetch({
      geocoding: () => jsonResponse(geocodingBody(BERLIN)),
      forecast: () => jsonResponse(forecastBody(21)),
    });
    const { result, search } = renderSearch();

    search('Berlin');
    await waitFor(() => {
      expect(result.current.state.status).toBe('success');
    });
    search('Berlin');

    await waitFor(() => {
      expect(requestsTo(fetchMock, 'forecast')).toHaveLength(2);
    });
  });
});

describe('useWeatherSearch — cleanup', () => {
  it('cancels the previous search and ignores its late response', async () => {
    const slowBerlin = deferred<Response>();
    const fetchMock = mockFetch({
      geocoding: (url) =>
        url.searchParams.get('name') === 'Berlin'
          ? slowBerlin.promise
          : jsonResponse(geocodingBody(PARIS)),
      forecast: () => jsonResponse(forecastBody(15)),
    });
    const { result, search } = renderSearch();

    search('Berlin');
    search('Paris');
    await waitFor(() => {
      expect(result.current.state).toMatchObject({ result: { name: 'Paris, France' } });
    });
    await act(async () => {
      slowBerlin.resolve(jsonResponse(geocodingBody(BERLIN)));
      await slowBerlin.promise;
    });

    expect(signalOf(fetchMock, 0)?.aborted).toBe(true);
    expect(result.current.state).toMatchObject({ result: { name: 'Paris, France' } });
  });

  it('cancels the request in flight when the component unmounts', () => {
    const fetchMock = mockFetch({ geocoding: () => deferred<Response>().promise });
    const { search, unmount } = renderSearch();

    search('Berlin');
    expect(signalOf(fetchMock, 0)?.aborted).toBe(false);
    unmount();

    expect(signalOf(fetchMock, 0)?.aborted).toBe(true);
  });
});
