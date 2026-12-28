import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <>
      <h1 className="page-title">Page not found</h1>
      <p className="notice">There is nothing at this address.</p>
      <Link to="/">Back to the products</Link>
    </>
  );
}
