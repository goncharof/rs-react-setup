import { Link } from 'react-router';
import type { Resource } from '../hooks/useResource';
import { toCatalogSearch } from '../routing/catalogUrl';
import type { CatalogQuery } from '../routing/catalogUrl';
import type { CharacterPage } from '../types';
import { CharacterList } from './CharacterList';
import { LoadingStatus } from './LoadingStatus';
import { Pagination } from './Pagination';

interface CharacterResultsProps {
  resource: Resource<CharacterPage>;
  query: CatalogQuery;
  selectedId: string | undefined;
}

export function CharacterResults({ resource, query, selectedId }: CharacterResultsProps) {
  if (resource.status === 'loading') {
    return <LoadingStatus label="Loading characters…" />;
  }

  if (resource.status === 'error') {
    return (
      <p className="error" role="alert">
        {resource.message}
      </p>
    );
  }

  const { characters, totalPages } = resource.data;

  if (characters.length === 0) {
    return (
      <div className="empty">
        <p>No characters found.</p>
        {query.page > 1 && (
          <Link to={{ search: toCatalogSearch({ ...query, page: 1 }) }}>Go to the first page</Link>
        )}
      </div>
    );
  }

  return (
    <>
      <CharacterList characters={characters} query={query} selectedId={selectedId} />
      <Pagination query={query} totalPages={totalPages} />
    </>
  );
}
