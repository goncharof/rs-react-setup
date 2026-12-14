import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { SAVED_LOCATIONS_KEY } from './hooks/useSavedLocations';
import {
  BERLIN,
  deferred,
  forecastBody,
  geocodingBody,
  jsonResponse,
  mockFetch,
  requestsTo,
} from './test/mockFetch';

async function searchFor(city: string, units?: string) {
  const user = userEvent.setup();
  if (units) {
    await user.selectOptions(screen.getByRole('combobox', { name: 'Units' }), units);
  }
  await user.type(screen.getByRole('searchbox', { name: 'City' }), city);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  return user;
}

function savedRegion() {
  return within(screen.getByRole('region', { name: 'Saved locations' }));
}

async function searchAndSave(city: string, units?: string) {
  const user = await searchFor(city, units);
  await user.click(await screen.findByRole('button', { name: 'Save location' }));
}

function mockBerlin() {
  mockFetch({
    geocoding: () => jsonResponse(geocodingBody(BERLIN)),
    forecast: () => jsonResponse(forecastBody(50, 3)),
  });
}

describe('App — layout', () => {
  it('shows a search area and a results area', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /weather dashboard/iu })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Search' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Current weather' })).toHaveTextContent(
      'Search for a city to see its current weather.',
    );
  });
});

describe('App — searching', () => {
  it('shows a loading indicator while fetching and the weather when done', async () => {
    const forecast = deferred<Response>();
    mockFetch({
      geocoding: () => jsonResponse(geocodingBody(BERLIN)),
      forecast: () => forecast.promise,
    });
    render(<App />);

    await searchFor('Berlin');

    expect(await screen.findByRole('status')).toHaveTextContent('Loading weather for Berlin');

    forecast.resolve(jsonResponse(forecastBody(21.4, 0)));

    const card = await screen.findByRole('article', { name: 'Berlin, Germany' });
    expect(card).toHaveTextContent('21.4°C');
    expect(card).toHaveTextContent('Clear sky');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('fetches and shows the weather in the selected units', async () => {
    const fetchMock = mockFetch({
      geocoding: () => jsonResponse(geocodingBody(BERLIN)),
      forecast: () => jsonResponse(forecastBody(70.5)),
    });
    render(<App />);

    await searchFor('Berlin', 'Imperial (°F)');

    expect(await screen.findByText('70.5°F')).toBeInTheDocument();
    expect(requestsTo(fetchMock, 'forecast')[0]?.searchParams.get('temperature_unit')).toBe(
      'fahrenheit',
    );
  });
});

describe('App — search errors', () => {
  it('explains an unknown city and keeps the console clean', async () => {
    const consoleError = vi.spyOn(console, 'error');
    mockFetch({ geocoding: () => jsonResponse(geocodingBody()) });
    render(<App />);

    await searchFor('Qwertyville');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No location found for "Qwertyville". Check the spelling and try again.',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('explains a network failure', async () => {
    mockFetch({ geocoding: () => Promise.reject(new TypeError('Failed to fetch')) });
    render(<App />);

    await searchFor('Berlin');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not reach the weather service. Check your connection and try again.',
    );
  });

  it('replaces the error with the result of the next successful search', async () => {
    mockFetch({
      geocoding: (url) =>
        jsonResponse(url.searchParams.get('name') === 'Berlin' ? geocodingBody(BERLIN) : {}),
      forecast: () => jsonResponse(forecastBody(10)),
    });
    render(<App />);

    const user = await searchFor('Nowhere');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: 'City' }));
    await searchFor('Berlin');

    expect(await screen.findByRole('article', { name: 'Berlin, Germany' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('App — saved locations', () => {
  beforeEach(mockBerlin);

  it('adds the current result to the saved list and marks it as saved', async () => {
    render(<App />);
    expect(savedRegion().getByText(/no saved locations yet/iu)).toBeInTheDocument();

    await searchAndSave('Berlin');

    expect(savedRegion().getByRole('article', { name: 'Berlin, Germany' })).toHaveTextContent(
      '50°C',
    );
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
  });
});

describe('App — persistence', () => {
  beforeEach(mockBerlin);

  it('keeps the saved locations after a reload', async () => {
    const { unmount } = render(<App />);
    await searchAndSave('Berlin');
    unmount();

    render(<App />);

    expect(savedRegion().getByRole('article', { name: 'Berlin, Germany' })).toHaveTextContent(
      '50°C',
    );
  });

  it('stores each location in the required shape, with the units chosen at search time', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    render(<App />);

    await searchAndSave('Berlin', 'Imperial (°F)');

    expect(savedRegion().getByText('50°F')).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(SAVED_LOCATIONS_KEY) ?? 'null')).toEqual([
      {
        id: '2950159:imperial',
        name: 'Berlin, Germany',
        latitude: 52.52437,
        longitude: 13.41053,
        units: 'imperial',
        weather: { tempC: expect.closeTo(10, 5), code: 3, fetchedAt: 1_700_000_000_000 },
        status: 'success',
      },
    ]);
  });
});

describe('App — error boundary', () => {
  it('replaces the dashboard with a fallback when the test button throws, and recovers', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Trigger test error' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.queryByRole('searchbox', { name: 'City' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /weather dashboard/iu })).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      'ErrorBoundary caught an error:',
      expect.any(Error),
      expect.any(String),
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('searchbox', { name: 'City' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the saved locations when the dashboard recovers from an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockBerlin();
    render(<App />);
    await searchAndSave('Berlin');
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Trigger test error' }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(savedRegion().getByRole('article', { name: 'Berlin, Germany' })).toBeInTheDocument();
  });
});
