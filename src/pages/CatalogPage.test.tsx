import { screen } from '@testing-library/react';
import {
  characterBody,
  deferred,
  jsonResponse,
  listRequests,
  mockApi,
  notFoundResponse,
  pageBody,
} from '../test/mockApi';
import { currentUrl, renderApp } from '../test/renderApp';

const TOTAL_PAGES = 3;

function mockCatalog() {
  return mockApi({
    list: (params) => {
      const page = Number(params.get('page'));
      const name = params.get('name') ?? 'Character';
      return jsonResponse(
        pageBody([characterBody(page, `${name} from page ${page}`)], TOTAL_PAGES),
      );
    },
  });
}

describe('pagination — first load', () => {
  it('shows the list and the pagination controls only after the data has loaded', async () => {
    const answer = deferred<Response>();
    mockApi({ list: () => answer.promise });

    renderApp('/?page=1');

    expect(screen.getByRole('status')).toHaveTextContent('Loading characters…');
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();

    answer.resolve(jsonResponse(pageBody([characterBody(1, 'Rick Sanchez')], TOTAL_PAGES)));

    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('Page 1 of 3');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('opens the page given in the URL', async () => {
    const fetchMock = mockCatalog();

    renderApp('/?page=2');

    expect(await screen.findByRole('link', { name: /from page 2/u })).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    expect(new Set(listRequests(fetchMock))).toEqual(new Set(['?page=2']));
  });
});

describe('pagination — changing the page', () => {
  it('moves forward and back and keeps the URL in step with the visible page', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await user.click(await screen.findByRole('link', { name: 'Next' }));

    expect(currentUrl()).toBe('/?page=2');
    expect(await screen.findByRole('link', { name: /from page 2/u })).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /from page 1/u })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Previous' }));

    expect(currentUrl()).toBe('/?page=1');
    expect(await screen.findByRole('link', { name: /from page 1/u })).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
  });

  it('never shows the previous page under the new URL while the next page loads', async () => {
    const second = deferred<Response>();
    mockApi({
      list: (params) =>
        params.get('page') === '1'
          ? jsonResponse(pageBody([characterBody(1, 'Rick Sanchez')], TOTAL_PAGES))
          : second.promise,
    });
    const { user } = renderApp('/?page=1');

    await user.click(await screen.findByRole('link', { name: 'Next' }));

    expect(currentUrl()).toBe('/?page=2');
    expect(screen.queryByRole('link', { name: /rick sanchez/iu })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Loading characters…');

    second.resolve(jsonResponse(pageBody([characterBody(21, 'Morty Smith')], TOTAL_PAGES)));

    expect(await screen.findByRole('link', { name: /morty smith/iu })).toBeInTheDocument();
  });
});

describe('pagination — limits and history', () => {
  it('offers no Previous link on the first page and no Next link on the last', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await screen.findByText('Page 1 of 3');
    expect(screen.queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Next' }));
    await user.click(await screen.findByRole('link', { name: 'Next' }));

    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
    expect(currentUrl()).toBe('/?page=3');
    expect(screen.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Previous' })).toBeInTheDocument();
  });

  it('goes back through the visited pages with the browser Back button', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await user.click(await screen.findByRole('link', { name: 'Next' }));
    await screen.findByText('Page 2 of 3');
    await user.click(screen.getByRole('button', { name: 'Browser back' }));

    expect(currentUrl()).toBe('/?page=1');
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();
  });
});

describe('pagination — empty and failed pages', () => {
  it('offers the first page when the requested page does not exist', async () => {
    mockApi({
      list: (params) =>
        params.get('page') === '1'
          ? jsonResponse(pageBody([characterBody(1, 'Rick Sanchez')], TOTAL_PAGES))
          : notFoundResponse(),
    });
    const { user } = renderApp('/?page=99');

    expect(await screen.findByText('No characters found.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Go to the first page' }));

    expect(currentUrl()).toBe('/?page=1');
    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
  });

  it('shows the error when the list cannot be loaded', async () => {
    mockApi({ list: () => jsonResponse({ error: 'boom' }, 500) });

    renderApp('/?page=1');

    expect(await screen.findByRole('alert')).toHaveTextContent(/error \(500\)/u);
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });
});

describe('search — from and into the URL', () => {
  it('fills the search box from the URL and asks the API for that name', async () => {
    const fetchMock = mockCatalog();

    renderApp('/?page=2&search=rick');

    expect(await screen.findByRole('link', { name: /rick from page 2/u })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('rick');
    expect(new Set(listRequests(fetchMock))).toEqual(new Set(['?page=2&name=rick']));
  });

  it('puts the search into the URL and resets the page to 1', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=2');

    await user.type(await screen.findByRole('searchbox', { name: 'Search by name' }), 'morty');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(currentUrl()).toBe('/?page=1&search=morty');
    expect(await screen.findByRole('link', { name: /morty from page 1/u })).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
  });

  it('searches when Enter is pressed and trims the text', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await user.type(screen.getByRole('searchbox', { name: 'Search by name' }), '  summer {Enter}');

    expect(currentUrl()).toBe('/?page=1&search=summer');
    expect(await screen.findByRole('link', { name: /summer from page 1/u })).toBeInTheDocument();
  });
});

describe('search — together with the page', () => {
  it('keeps the search when the page changes', async () => {
    const fetchMock = mockCatalog();
    const { user } = renderApp('/?page=1&search=rick');

    await user.click(await screen.findByRole('link', { name: 'Next' }));

    expect(currentUrl()).toBe('/?page=2&search=rick');
    expect(await screen.findByRole('link', { name: /rick from page 2/u })).toBeInTheDocument();
    expect(listRequests(fetchMock).at(-1)).toBe('?page=2&name=rick');
  });

  it('removes the search from the URL when the box is cleared', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=2&search=rick');

    await user.clear(await screen.findByRole('searchbox', { name: 'Search by name' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(currentUrl()).toBe('/?page=1');
    expect(
      await screen.findByRole('link', { name: /character from page 1/iu }),
    ).toBeInTheDocument();
  });
});

describe('search — history and no matches', () => {
  it('restores the search box and the page when the user goes back', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await user.click(await screen.findByRole('link', { name: 'Next' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'rick{Enter}');
    await screen.findByRole('link', { name: /rick from page 1/u });
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await user.click(screen.getByRole('button', { name: 'Browser back' }));

    expect(currentUrl()).toBe('/?page=2');
    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('');
    expect(
      await screen.findByRole('link', { name: /character from page 2/iu }),
    ).toBeInTheDocument();
  });

  it('says so when nothing matches the search', async () => {
    mockApi({ list: () => notFoundResponse() });

    renderApp('/?page=1&search=zzz');

    expect(await screen.findByText('No characters found.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Go to the first page' })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });
});
