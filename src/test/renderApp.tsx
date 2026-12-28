import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../App';
import type { Quantities } from '../store/cart';
import { ThemeProvider } from '../theme/ThemeProvider';
import { mockProductsApi } from './mockApi';
import { seedCart } from './stores';

export function renderApp(url = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[url]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

export async function renderCatalog() {
  const fetchMock = mockProductsApi();
  renderApp('/');
  await screen.findByRole('heading', { name: 'Canvas Backpack' });
  return { user: userEvent.setup(), fetchMock };
}

export async function renderCart(quantities: Quantities) {
  seedCart(quantities);
  mockProductsApi();
  renderApp('/cart');
  await screen.findByRole('region', { name: 'Cart totals' });
  return userEvent.setup();
}
