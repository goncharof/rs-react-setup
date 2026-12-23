import { Navigate, Outlet, useLocation, useMatch, useSearchParams } from 'react-router';
import { characterPageUrl, fetchCharacterPage } from '../api/characters';
import { CharacterResults } from '../components/CharacterResults';
import { SearchForm } from '../components/SearchForm';
import { useResource } from '../hooks/useResource';
import { parseCatalogQuery, toCatalogParams, toCatalogSearch } from '../routing/catalogUrl';

export function CatalogPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = useMatch('/character/:id')?.params.id;

  const query = parseCatalogQuery(searchParams);
  const canonicalSearch = toCatalogSearch(query);
  const resource = useResource(characterPageUrl(query), fetchCharacterPage);

  if (location.search !== canonicalSearch) {
    return <Navigate to={{ search: canonicalSearch }} replace />;
  }

  function handleSearch(search: string) {
    if (search !== query.search || query.page !== 1) {
      setSearchParams(toCatalogParams({ page: 1, search }));
    }
  }

  return (
    <div className="catalog">
      <section className="catalog__list" aria-label="Characters">
        <SearchForm key={query.search} initialValue={query.search} onSearch={handleSearch} />
        <CharacterResults resource={resource} query={query} selectedId={selectedId} />
      </section>
      <Outlet />
    </div>
  );
}
