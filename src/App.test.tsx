import { screen, within } from '@testing-library/react';
import { characterBody, jsonResponse, listRequests, mockApi, pageBody } from './test/mockApi';
import { currentUrl, renderApp } from './test/renderApp';

function mockCatalog() {
  return mockApi({
    list: () => jsonResponse(pageBody([characterBody(1, 'Rick Sanchez')], 3)),
    character: (id) => jsonResponse(characterBody(Number(id), 'Abradolf Lincler')),
  });
}

describe('routing — page in the URL', () => {
  it('adds page 1 to the bare root URL and shows the first page', async () => {
    const fetchMock = mockCatalog();

    renderApp('/');

    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(currentUrl()).toBe('/?page=1');
    expect(new Set(listRequests(fetchMock))).toEqual(new Set(['?page=1']));
  });

  it.each(['/?page=abc', '/?page=0', '/?page=-3', '/?page=2.5', '/?search=', '/?page='])(
    'replaces %s with page 1',
    async (url) => {
      mockCatalog();

      renderApp(url);

      expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();
      expect(currentUrl()).toBe('/?page=1');
    },
  );

  it('keeps the path when it adds the page to a details URL', async () => {
    mockCatalog();

    renderApp('/character/7');

    expect(await screen.findByRole('heading', { name: 'Abradolf Lincler' })).toBeInTheDocument();
    expect(currentUrl()).toBe('/character/7?page=1');
  });

  it('does not let the user go back to the URL without a page', async () => {
    mockCatalog();
    const { user } = renderApp('/about');

    await user.click(screen.getByRole('link', { name: 'Characters' }));
    await screen.findByText('Page 1 of 3');
    await user.click(screen.getByRole('button', { name: 'Browser back' }));

    expect(currentUrl()).toBe('/about');
  });
});

describe('routing — layout and navigation', () => {
  it('renders every page inside the shared layout', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');
    const title = screen.getByRole('heading', { level: 1, name: 'Character Catalog' });

    await user.click(screen.getByRole('link', { name: 'About' }));

    expect(screen.getByRole('heading', { level: 2, name: 'About' })).toBeInTheDocument();
    expect(title).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('opens the About page from the navigation and marks it as current', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await user.click(screen.getByRole('link', { name: 'About' }));

    expect(currentUrl()).toBe('/about');
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Characters' })).not.toHaveAttribute('aria-current');
  });

  it('names the author and links to the RS School React course on the About page', () => {
    renderApp('/about');

    expect(screen.getByRole('link', { name: 'goncharof' })).toHaveAttribute(
      'href',
      'https://github.com/goncharof',
    );
    expect(screen.getByRole('link', { name: 'RS School React course' })).toHaveAttribute(
      'href',
      'https://rs.school/courses/reactjs',
    );
  });

  it('returns from the About page to the catalog', async () => {
    mockCatalog();
    const { user } = renderApp('/about');

    await user.click(screen.getByRole('link', { name: 'Characters' }));

    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(currentUrl()).toBe('/?page=1');
  });
});

describe('routing — unknown routes', () => {
  it.each(['/nowhere', '/about/team', '/character', '/character/1/episodes'])(
    'shows the 404 page for %s',
    (url) => {
      const fetchMock = mockCatalog();

      renderApp(url);

      const main = within(screen.getByRole('main'));
      expect(main.getByRole('heading', { name: /404/u })).toBeInTheDocument();
      expect(main.getByText(url)).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1, name: 'Character Catalog' })).toBeVisible();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('leads from the 404 page back to the catalog', async () => {
    mockCatalog();
    const { user } = renderApp('/nowhere');

    await user.click(screen.getByRole('link', { name: 'Back to the catalog' }));

    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(currentUrl()).toBe('/?page=1');
  });
});
