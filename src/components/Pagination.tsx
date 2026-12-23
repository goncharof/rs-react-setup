import { Link } from 'react-router';
import { toCatalogSearch } from '../routing/catalogUrl';
import type { CatalogQuery } from '../routing/catalogUrl';

interface PaginationProps {
  query: CatalogQuery;
  totalPages: number;
}

export function Pagination({ query, totalPages }: PaginationProps) {
  const { page } = query;

  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 ? (
        <Link className="button" to={{ search: toCatalogSearch({ ...query, page: page - 1 }) }}>
          Previous
        </Link>
      ) : (
        <span className="button button--disabled">Previous</span>
      )}
      <span className="pagination__status">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link className="button" to={{ search: toCatalogSearch({ ...query, page: page + 1 }) }}>
          Next
        </Link>
      ) : (
        <span className="button button--disabled">Next</span>
      )}
    </nav>
  );
}
