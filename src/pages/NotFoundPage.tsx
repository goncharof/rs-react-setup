import { Link, useLocation } from 'react-router';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <section className="page">
      <h2>404 — Page not found</h2>
      <p>
        There is no page at <code>{pathname}</code>.
      </p>
      <Link to="/">Back to the catalog</Link>
    </section>
  );
}
