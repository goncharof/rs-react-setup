import { useId } from 'react';
import { useSavedLocations } from '../hooks/useSavedLocations';
import { useWeatherSearch } from '../hooks/useWeatherSearch';
import { SavedLocations } from './SavedLocations';
import { SearchBar } from './SearchBar';
import { SearchResult } from './SearchResult';

/** Owns the dashboard's state and hands plain props down to the presentational components. */
export function Dashboard() {
  const { state: searchState, search } = useWeatherSearch();
  const [locations, dispatch] = useSavedLocations();
  const searchHeadingId = useId();
  const resultHeadingId = useId();
  const savedHeadingId = useId();

  // Derived during render — no extra state to keep in sync with the list.
  const isResultSaved =
    searchState.status === 'success' &&
    locations.some((location) => location.id === searchState.result.id);

  return (
    <div className="dashboard">
      <section className="panel" aria-labelledby={searchHeadingId}>
        <h2 id={searchHeadingId}>Search</h2>
        <SearchBar onSearch={search} />
      </section>

      <section className="panel" aria-labelledby={resultHeadingId}>
        <h2 id={resultHeadingId}>Current weather</h2>
        <SearchResult
          state={searchState}
          isSaved={isResultSaved}
          onSave={(result) => dispatch({ type: 'added', result })}
        />
      </section>

      <section className="panel" aria-labelledby={savedHeadingId}>
        <h2 id={savedHeadingId}>Saved locations</h2>
        <SavedLocations locations={locations} dispatch={dispatch} />
      </section>
    </div>
  );
}
