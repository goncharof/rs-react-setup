import { useId } from 'react';
import { useWeatherSearch } from '../hooks/useWeatherSearch';
import { SearchBar } from './SearchBar';
import { SearchResult } from './SearchResult';

/** Owns the dashboard's state and hands plain props down to the presentational components. */
export function Dashboard() {
  const { state: searchState, search } = useWeatherSearch();
  const searchHeadingId = useId();
  const resultHeadingId = useId();

  return (
    <div className="dashboard">
      <section className="panel panel--search" aria-labelledby={searchHeadingId}>
        <h2 id={searchHeadingId}>Search</h2>
        <SearchBar onSearch={search} />
      </section>

      <section className="panel" aria-labelledby={resultHeadingId}>
        <h2 id={resultHeadingId}>Current weather</h2>
        <SearchResult state={searchState} />
      </section>
    </div>
  );
}
