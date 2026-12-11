import { useCallback, useEffect, useState } from 'react';
import { searchWeather, toErrorMessage } from '../api/openMeteo';
import type { Units, WeatherResult } from '../types';

export type SearchState =
  | { status: 'idle' }
  | { status: 'loading'; city: string }
  | { status: 'success'; result: WeatherResult }
  | { status: 'error'; error: string };

interface SearchRequest {
  city: string;
  units: Units;
}

interface WeatherSearch {
  state: SearchState;
  search: (city: string, units: Units) => void;
}

/**
 * Runs the city search. The event handler only records *what* to fetch (`request`); the effect does
 * the fetching, so the request is tied to the component's lifecycle and gets cleaned up with it.
 */
export function useWeatherSearch(): WeatherSearch {
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const [state, setState] = useState<SearchState>({ status: 'idle' });

  useEffect(() => {
    if (request === null) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;

    searchWeather(request.city, request.units, signal).then(
      (result) => {
        if (!signal.aborted) {
          setState({ status: 'success', result });
        }
      },
      (error: unknown) => {
        if (!signal.aborted) {
          setState({ status: 'error', error: toErrorMessage(error) });
        }
      },
    );

    // Runs before the next search and on unmount: the old request is cancelled and, because of the
    // `aborted` checks above, can never write its (now stale) outcome into state.
    return () => {
      controller.abort();
    };
  }, [request]);

  const search = useCallback((city: string, units: Units) => {
    // A new object every time, so searching the same city again still re-runs the effect.
    setRequest({ city, units });
    setState({ status: 'loading', city });
  }, []);

  return { state, search };
}
