import { act, renderHook } from '@testing-library/react';
import type { SavedLocation, WeatherResult } from '../types';
import { SAVED_LOCATIONS_KEY, useSavedLocations } from './useSavedLocations';

const RESULT: WeatherResult = {
  id: 'berlin:metric',
  name: 'Berlin, Germany',
  latitude: 52.52,
  longitude: 13.41,
  units: 'metric',
  weather: { tempC: 10, code: 3, fetchedAt: 1000 },
};

const SAVED: SavedLocation = { ...RESULT, status: 'success' };

function storedLocations(): unknown {
  return JSON.parse(window.localStorage.getItem(SAVED_LOCATIONS_KEY) ?? 'null');
}

describe('useSavedLocations', () => {
  it('starts with an empty list when nothing was saved before', () => {
    const { result } = renderHook(() => useSavedLocations());

    expect(result.current[0]).toEqual([]);
  });

  it('persists every change to the list', () => {
    const { result } = renderHook(() => useSavedLocations());

    act(() => {
      result.current[1]({ type: 'added', result: RESULT });
    });

    expect(result.current[0]).toEqual([SAVED]);
    expect(storedLocations()).toEqual([SAVED]);

    act(() => {
      result.current[1]({ type: 'removed', id: SAVED.id });
    });

    expect(storedLocations()).toEqual([]);
  });
});

describe('useSavedLocations — restoring', () => {
  it('restores the saved list on the next visit', () => {
    window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify([SAVED]));

    const { result } = renderHook(() => useSavedLocations());

    expect(result.current[0]).toEqual([SAVED]);
  });

  it('does not resume a request that was interrupted by a reload', () => {
    window.localStorage.setItem(
      SAVED_LOCATIONS_KEY,
      JSON.stringify([{ ...SAVED, status: 'loading' }]),
    );

    const { result } = renderHook(() => useSavedLocations());

    expect(result.current[0]).toEqual([{ ...SAVED, status: 'idle' }]);
  });

  it('ignores stored data it does not understand', () => {
    window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify({ broken: true }));

    const { result } = renderHook(() => useSavedLocations());

    expect(result.current[0]).toEqual([]);
  });
});
