import type { SearchState } from '../hooks/useWeatherSearch';
import type { WeatherResult } from '../types';
import { WeatherCard } from './WeatherCard';

interface SearchResultProps {
  state: SearchState;
  /** Whether the shown result is already in the saved list. */
  isSaved: boolean;
  onSave: (result: WeatherResult) => void;
}

/** The results area: exactly one of hint, loading indicator, error message or weather card. */
export function SearchResult({ state, isSaved, onSave }: SearchResultProps) {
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
    return (
      <WeatherCard name={result.name} units={result.units} weather={result.weather}>
        <div className="actions">
          <button
            type="button"
            className="button"
            disabled={isSaved}
            onClick={() => onSave(result)}
          >
            {isSaved ? 'Saved' : 'Save location'}
          </button>
        </div>
      </WeatherCard>
    );
  }

  return <p className="hint">Search for a city to see its current weather.</p>;
}
