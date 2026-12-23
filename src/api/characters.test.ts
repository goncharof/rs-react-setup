import {
  characterBody,
  characterRequests,
  jsonResponse,
  listRequests,
  mockApi,
  notFoundResponse,
  pageBody,
} from '../test/mockApi';
import {
  characterPageUrl,
  characterUrl,
  fetchCharacter,
  fetchCharacterPage,
  toErrorMessage,
} from './characters';

describe('characterPageUrl', () => {
  it('asks for the page', () => {
    expect(characterPageUrl({ page: 2, search: '' })).toBe(
      'https://rickandmortyapi.com/api/character?page=2',
    );
  });

  it('sends the search as the name filter', () => {
    expect(characterPageUrl({ page: 1, search: 'rick sanchez' })).toBe(
      'https://rickandmortyapi.com/api/character?page=1&name=rick+sanchez',
    );
  });
});

describe('fetchCharacterPage', () => {
  it('returns the characters and the page count', async () => {
    const fetchMock = mockApi({
      list: () =>
        jsonResponse(pageBody([characterBody(1, 'Rick Sanchez'), characterBody(2, 'Morty')], 42)),
    });

    const page = await fetchCharacterPage(characterPageUrl({ page: 3, search: 'r' }));

    expect(listRequests(fetchMock)).toEqual(['?page=3&name=r']);
    expect(page.totalPages).toBe(42);
    expect(page.totalCount).toBe(2);
    expect(page.characters).toEqual([
      {
        id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        gender: 'Male',
        origin: 'Earth (C-137)',
        location: 'Citadel of Ricks',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episodeCount: 2,
      },
      expect.objectContaining({ id: 2, name: 'Morty' }),
    ]);
  });

  it('treats "nothing here" as an empty page', async () => {
    mockApi({ list: () => notFoundResponse() });

    await expect(fetchCharacterPage(characterPageUrl({ page: 1, search: 'zzz' }))).resolves.toEqual(
      { characters: [], totalPages: 0, totalCount: 0 },
    );
  });
});

describe('fetchCharacterPage — incomplete data', () => {
  it('fills in missing optional fields', async () => {
    mockApi({
      list: () =>
        jsonResponse(
          pageBody([
            characterBody(5, 'Jerry', {
              status: '',
              origin: null,
              location: {},
              image: null,
              episode: null,
            }),
          ]),
        ),
    });

    const page = await fetchCharacterPage(characterPageUrl({ page: 1, search: '' }));

    expect(page.characters[0]).toMatchObject({
      status: 'unknown',
      origin: 'unknown',
      location: 'unknown',
      image: '',
      episodeCount: 0,
    });
  });

  it.each([
    ['a body that is not an object', 'nope'],
    ['a body without paging info', { results: [] }],
    ['a body without results', { info: { pages: 1, count: 0 } }],
    ['a character without an id', pageBody([{ name: 'Nobody' }])],
  ])('rejects %s', async (_title, body) => {
    mockApi({ list: () => jsonResponse(body) });

    await expect(fetchCharacterPage(characterPageUrl({ page: 1, search: '' }))).rejects.toThrow(
      /unexpected response/iu,
    );
  });
});

describe('fetchCharacterPage — failures', () => {
  it('reports a server error with its status', async () => {
    mockApi({ list: () => jsonResponse({ error: 'boom' }, 500) });

    await expect(fetchCharacterPage(characterPageUrl({ page: 1, search: '' }))).rejects.toThrow(
      /error \(500\)/u,
    );
  });

  it('reports a response that is not JSON', async () => {
    mockApi({ list: () => new Response('<html>', { status: 200 }) });

    await expect(fetchCharacterPage(characterPageUrl({ page: 1, search: '' }))).rejects.toThrow(
      /unexpected response/iu,
    );
  });

  it('reports a network failure', async () => {
    mockApi({ list: () => Promise.reject(new TypeError('Failed to fetch')) });

    await expect(fetchCharacterPage(characterPageUrl({ page: 1, search: '' }))).rejects.toThrow(
      /could not reach/iu,
    );
  });

  it('passes an abort through untouched', async () => {
    mockApi({ list: () => jsonResponse(pageBody([])) });
    const controller = new AbortController();
    controller.abort();

    await expect(
      fetchCharacterPage(characterPageUrl({ page: 1, search: '' }), controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('fetchCharacter', () => {
  it('returns the character', async () => {
    const fetchMock = mockApi({ character: () => jsonResponse(characterBody(7, 'Abradolf')) });

    const character = await fetchCharacter(characterUrl('7'));

    expect(characterRequests(fetchMock)).toEqual(['7']);
    expect(character).toMatchObject({ id: 7, name: 'Abradolf', episodeCount: 2 });
  });

  it('returns null when the character does not exist', async () => {
    mockApi({ character: () => jsonResponse({ error: 'Character not found' }, 404) });

    await expect(fetchCharacter(characterUrl('99999'))).resolves.toBeNull();
  });

  it('rejects a malformed character', async () => {
    mockApi({ character: () => jsonResponse({ id: 'seven' }) });

    await expect(fetchCharacter(characterUrl('7'))).rejects.toThrow(/unexpected response/iu);
  });
});

describe('toErrorMessage', () => {
  it('uses the message of an Error', () => {
    expect(toErrorMessage(new Error('Readable'))).toBe('Readable');
  });

  it.each([[new Error('')], ['a string'], [undefined]])(
    'falls back to a generic message for %o',
    (error) => {
      expect(toErrorMessage(error)).toMatch(/something went wrong/iu);
    },
  );
});
