import type { SearchState } from '../hooks/useWeatherSearch';
import { WeatherCard } from './WeatherCard';

interface SearchResultProps {
  state: SearchState;
}

/** The results area: exactly one of hint, loading indicator, error message or weather card. */
export function SearchResult({ state }: SearchResultProps) {
  if (state.status === 'loading') {
    return (
      <output className="status">
        <span className="spinner" aria-hidden="true" />
        Loading weather for {state.city}…
      </output>
    );
  }

  if (state.status === 'error') {
    return (
      <p className="error" role="alert">
        {state.error}
      </p>
    );
  }

  if (state.status === 'success') {
    const { result } = state;
    return <WeatherCard name={result.name} units={result.units} weather={result.weather} />;
  }

  return <p className="hint">Search for a city to see its current weather.</p>;
}
