import { screen, within } from '@testing-library/react';
import {
  characterBody,
  characterRequests,
  deferred,
  jsonResponse,
  listRequests,
  mockApi,
  pageBody,
} from '../test/mockApi';
import { currentUrl, renderApp } from '../test/renderApp';

const NAMES: Record<string, string> = { '1': 'Rick Sanchez', '2': 'Morty Smith' };

function listResponse(): Response {
  return jsonResponse(
    pageBody([characterBody(1, 'Rick Sanchez'), characterBody(2, 'Morty Smith')], 3),
  );
}

function mockCatalog() {
  return mockApi({
    list: listResponse,
    character: (id) =>
      jsonResponse(characterBody(Number(id), NAMES[id] ?? `Character ${id}`, { status: 'Dead' })),
  });
}

function getDetails() {
  return within(screen.getByRole('complementary', { name: 'Character details' }));
}

describe('character details — opening', () => {
  it('selects nothing on first load', async () => {
    const fetchMock = mockCatalog();

    renderApp('/?page=1');

    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(characterRequests(fetchMock)).toEqual([]);
  });

  it('opens the details beside the list and keeps the page and the search in the URL', async () => {
    const answer = deferred<Response>();
    const fetchMock = mockApi({ list: listResponse, character: () => answer.promise });
    const { user } = renderApp('/?page=2&search=rick');

    await user.click(await screen.findByRole('link', { name: /rick sanchez/iu }));

    expect(currentUrl()).toBe('/character/1?page=2&search=rick');
    expect(getDetails().getByRole('status')).toHaveTextContent('Loading details…');
    expect(screen.getByRole('link', { name: /morty smith/iu })).toBeInTheDocument();

    answer.resolve(jsonResponse(characterBody(1, 'Rick Sanchez', { status: 'Dead' })));

    expect(await getDetails().findByRole('heading', { name: 'Rick Sanchez' })).toBeInTheDocument();
    expect(getDetails().queryByRole('status')).not.toBeInTheDocument();
    expect(getDetails().getByText('Dead')).toBeInTheDocument();
    expect(getDetails().getByText('Earth (C-137)')).toBeInTheDocument();
    expect(getDetails().getByRole('img', { name: 'Rick Sanchez' })).toBeInTheDocument();
    expect(characterRequests(fetchMock)).toContain('1');
  });
});

describe('character details — closing', () => {
  it('closes the details and leaves the list as it was', async () => {
    const fetchMock = mockCatalog();
    const { user } = renderApp('/?page=2&search=rick');

    await user.click(await screen.findByRole('link', { name: /rick sanchez/iu }));
    await getDetails().findByRole('heading', { name: 'Rick Sanchez' });
    const listRequestsBefore = listRequests(fetchMock).length;
    await user.click(getDetails().getByRole('button', { name: 'Close' }));

    expect(currentUrl()).toBe('/?page=2&search=rick');
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(listRequests(fetchMock)).toHaveLength(listRequestsBefore);
  });

  it('can be closed while the details are still loading', async () => {
    mockApi({ list: listResponse, character: () => deferred<Response>().promise });
    const { user } = renderApp('/character/1?page=1');

    await user.click(getDetails().getByRole('button', { name: 'Close' }));

    expect(currentUrl()).toBe('/?page=1');
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});

describe('character details — direct links and selection', () => {
  it('opens the details from a direct link', async () => {
    mockCatalog();

    renderApp('/character/2?page=1');

    expect(await getDetails().findByRole('heading', { name: 'Morty Smith' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(currentUrl()).toBe('/character/2?page=1');
  });

  it('marks the selected character in the list and the catalog in the navigation', async () => {
    mockCatalog();
    const { user } = renderApp('/?page=1');

    await user.click(await screen.findByRole('link', { name: /morty smith/iu }));

    expect(screen.getByRole('link', { name: /morty smith/iu })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('link', { name: /rick sanchez/iu })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Characters' })).toHaveClass('active');
  });
});

describe('character details — changing the selection or the page', () => {
  it('switches to another character', async () => {
    mockCatalog();
    const { user } = renderApp('/character/1?page=1');

    await getDetails().findByRole('heading', { name: 'Rick Sanchez' });
    await user.click(screen.getByRole('link', { name: /morty smith/iu }));

    expect(currentUrl()).toBe('/character/2?page=1');
    expect(getDetails().queryByRole('heading', { name: 'Rick Sanchez' })).not.toBeInTheDocument();
    expect(await getDetails().findByRole('heading', { name: 'Morty Smith' })).toBeInTheDocument();
  });

  it('stays open when the page changes', async () => {
    mockCatalog();
    const { user } = renderApp('/character/1?page=1');

    await getDetails().findByRole('heading', { name: 'Rick Sanchez' });
    await user.click(screen.getByRole('link', { name: 'Next' }));

    expect(currentUrl()).toBe('/character/1?page=2');
    expect(getDetails().getByRole('heading', { name: 'Rick Sanchez' })).toBeInTheDocument();
  });
});

describe('character details — missing and failed', () => {
  it('says so when the character does not exist', async () => {
    mockApi({
      list: listResponse,
      character: () => jsonResponse({ error: 'Character not found' }, 404),
    });

    renderApp('/character/99999?page=1');

    expect(await getDetails().findByText('Character not found.')).toBeInTheDocument();
    expect(getDetails().getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it.each(['abc', '0', '1.5'])('does not ask the API for the invalid id "%s"', async (id) => {
    const fetchMock = mockCatalog();

    renderApp(`/character/${id}?page=1`);

    expect(getDetails().getByText('Character not found.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /rick sanchez/iu })).toBeInTheDocument();
    expect(characterRequests(fetchMock)).toEqual([]);
  });

  it('shows the error when the details cannot be loaded', async () => {
    mockApi({ list: listResponse, character: () => jsonResponse({ error: 'boom' }, 500) });

    renderApp('/character/1?page=1');

    expect(await getDetails().findByRole('alert')).toHaveTextContent(/error \(500\)/u);
  });
});
