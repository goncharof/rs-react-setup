import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { App } from '../App';

function BrowserProbe() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  function handleBack() {
    void navigate(-1);
  }

  return (
    <footer>
      <span data-testid="url">{pathname + search}</span>
      <button type="button" onClick={handleBack}>
        Browser back
      </button>
    </footer>
  );
}

export function renderApp(url: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[url]}>
      <App />
      <BrowserProbe />
    </MemoryRouter>,
  );
  return { user };
}

export function currentUrl(): string {
  return screen.getByTestId('url').textContent;
}
