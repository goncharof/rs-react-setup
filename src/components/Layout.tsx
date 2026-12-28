import { Link, NavLink, Outlet } from 'react-router';
import { CartSummary } from './CartSummary';
import { ThemeSwitch } from './ThemeSwitch';

export function Layout() {
  return (
    <div className="app">
      <header className="header">
        <Link to="/" className="header__brand">
          Mini-shop
        </Link>
        <nav className="header__nav" aria-label="Main">
          <NavLink to="/" end className="nav-link">
            Products
          </NavLink>
          <CartSummary />
        </nav>
        <ThemeSwitch />
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
