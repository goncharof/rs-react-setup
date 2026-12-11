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

    return () => {
      controller.abort();
    };
  }, [request]);

  const search = useCallback((city: string, units: Units) => {
    setRequest({ city, units });
    setState({ status: 'loading', city });
  }, []);

  return { state, search };
}
