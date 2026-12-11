import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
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
