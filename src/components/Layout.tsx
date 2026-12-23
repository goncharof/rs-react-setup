import { NavLink, Outlet, useMatch } from 'react-router';

export function Layout() {
  const isDetailsOpen = useMatch('/character/:id') !== null;

  return (
    <div className="app">
      <header className="app__header">
        <h1>Character Catalog</h1>
        <nav className="app__nav" aria-label="Main">
          <NavLink
            to="/"
            className={({ isActive }) => (isActive || isDetailsOpen ? 'active' : undefined)}
          >
            Characters
          </NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
