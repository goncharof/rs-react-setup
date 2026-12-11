import type { SavedLocation, Weather, WeatherResult } from '../types';
import { restoreSavedLocations, savedLocationsReducer } from './savedLocations';

const WEATHER: Weather = { tempC: 12, code: 3, fetchedAt: 1000 };
const FRESH: Weather = { tempC: 18, code: 0, fetchedAt: 2000 };

const BERLIN_RESULT: WeatherResult = {
  id: 'berlin:metric',
  name: 'Berlin, Germany',
  latitude: 52.52,
  longitude: 13.41,
  units: 'metric',
  weather: WEATHER,
};

function location(overrides: Partial<SavedLocation> = {}): SavedLocation {
  return { ...BERLIN_RESULT, status: 'success', ...overrides };
}

const PARIS = location({ id: 'paris:imperial', name: 'Paris, France', units: 'imperial' });

describe('savedLocationsReducer — add and remove', () => {
  it('adds a search result as a settled item with its weather cached', () => {
    const state = savedLocationsReducer([], { type: 'added', result: BERLIN_RESULT });

    expect(state).toEqual([{ ...BERLIN_RESULT, status: 'success' }]);
  });

  it('keeps the existing items and appends the new one last', () => {
    const state = savedLocationsReducer([PARIS], { type: 'added', result: BERLIN_RESULT });

    expect(state.map((item) => item.id)).toEqual(['paris:imperial', 'berlin:metric']);
  });

  it('does not add the same location twice', () => {
    const initial = [location()];

    expect(savedLocationsReducer(initial, { type: 'added', result: BERLIN_RESULT })).toBe(initial);
  });

  it('removes only the requested item', () => {
    const state = savedLocationsReducer([location(), PARIS], {
      type: 'removed',
      id: 'berlin:metric',
    });

    expect(state).toEqual([PARIS]);
  });

  it('never mutates the previous state', () => {
    const initial = Object.freeze([Object.freeze(location())]) as SavedLocation[];

    expect(() => {
      savedLocationsReducer(initial, { type: 'added', result: { ...BERLIN_RESULT, id: 'x' } });
      savedLocationsReducer(initial, { type: 'removed', id: 'berlin:metric' });
      savedLocationsReducer(initial, { type: 'refetch_requested', id: 'berlin:metric' });
    }).not.toThrow();
  });
});

describe('savedLocationsReducer — fetch lifecycle', () => {
  it('moves an item to loading on a refetch, keeping the cached weather', () => {
    const initial = [location({ status: 'error', error: 'Offline' }), PARIS];

    const state = savedLocationsReducer(initial, {
      type: 'refetch_requested',
      id: 'berlin:metric',
    });

    expect(state[0]).toEqual(location({ status: 'loading', error: undefined }));
    expect(state[1]).toBe(PARIS);
  });

  it('ignores a refetch for an item that is already loading', () => {
    const initial = [location({ status: 'loading' })];

    expect(savedLocationsReducer(initial, { type: 'refetch_requested', id: 'berlin:metric' })).toBe(
      initial,
    );
  });

  it('stores the new weather when the fetch succeeds', () => {
    const initial = [location({ status: 'loading' })];

    const state = savedLocationsReducer(initial, {
      type: 'fetch_succeeded',
      id: 'berlin:metric',
      weather: FRESH,
    });

    expect(state).toEqual([location({ status: 'success', weather: FRESH })]);
  });

  it('records a readable error and keeps the last known weather when the fetch fails', () => {
    const initial = [location({ status: 'loading' })];

    const state = savedLocationsReducer(initial, {
      type: 'fetch_failed',
      id: 'berlin:metric',
      error: 'Could not reach the weather service.',
    });

    expect(state).toEqual([
      location({ status: 'error', error: 'Could not reach the weather service.' }),
    ]);
  });
});

describe('savedLocationsReducer — stale and unknown updates', () => {
  it('ignores a response for an item that is no longer loading', () => {
    const initial = [location({ status: 'success' })];

    expect(
      savedLocationsReducer(initial, {
        type: 'fetch_succeeded',
        id: 'berlin:metric',
        weather: FRESH,
      }),
    ).toBe(initial);
    expect(
      savedLocationsReducer(initial, { type: 'fetch_failed', id: 'berlin:metric', error: 'Late' }),
    ).toBe(initial);
  });

  it('ignores updates for an item that was removed meanwhile', () => {
    const initial = [PARIS];

    expect(savedLocationsReducer(initial, { type: 'refetch_requested', id: 'gone' })).toBe(initial);
    expect(
      savedLocationsReducer(initial, { type: 'fetch_succeeded', id: 'gone', weather: FRESH }),
    ).toBe(initial);
  });
});

describe('restoreSavedLocations', () => {
  it('returns an empty list for anything that is not a list', () => {
    expect(restoreSavedLocations(null)).toEqual([]);
    expect(restoreSavedLocations({ id: 'berlin:metric' })).toEqual([]);
  });

  it('keeps valid items, with or without cached weather', () => {
    const stored = [location(), location({ id: 'no-weather', weather: undefined, status: 'idle' })];

    expect(restoreSavedLocations(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
  });

  it('drops malformed entries', () => {
    const stored = [
      location(),
      'not a location',
      { ...location(), units: 'kelvin' },
      { ...location(), status: 'pending' },
      { ...location(), weather: { tempC: 'warm' } },
      { ...location(), latitude: undefined },
    ];

    expect(restoreSavedLocations(stored)).toEqual([location()]);
  });

  it('resets an item that was saved mid-request back to idle', () => {
    expect(restoreSavedLocations([location({ status: 'loading' })])).toEqual([
      location({ status: 'idle' }),
    ]);
  });
});
