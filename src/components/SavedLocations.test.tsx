import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducer } from 'react';
import { savedLocationsReducer } from '../state/savedLocations';
import { deferred, forecastBody, jsonResponse, mockFetch, requestsTo } from '../test/mockFetch';
import type { SavedLocation } from '../types';
import { SavedLocations } from './SavedLocations';

const BERLIN: SavedLocation = {
  id: 'berlin:metric',
  name: 'Berlin, Germany',
  latitude: 52.52,
  longitude: 13.41,
  units: 'metric',
  weather: { tempC: 10, code: 3, fetchedAt: 1000 },
  status: 'success',
};

const AUSTIN: SavedLocation = {
  id: 'austin:imperial',
  name: 'Austin, United States',
  latitude: 30.27,
  longitude: -97.74,
  units: 'imperial',
  weather: { tempC: 30, code: 0, fetchedAt: 1000 },
  status: 'success',
};

/** The list driven by the real reducer — the app's wiring, minus the search and the storage. */
function SavedList({ initial }: { initial: SavedLocation[] }) {
  const [locations, dispatch] = useReducer(savedLocationsReducer, initial);
  return <SavedLocations locations={locations} dispatch={dispatch} />;
}

function setup(initial: SavedLocation[] = [BERLIN, AUSTIN]) {
  const user = userEvent.setup();
  render(<SavedList initial={initial} />);
  return {
    user,
    berlin: () => within(screen.getByRole('article', { name: BERLIN.name })),
    refreshBerlin: () => screen.getByRole('button', { name: 'Refresh Berlin, Germany' }),
  };
}

describe('SavedLocations — list', () => {
  it('invites the user to save a location when the list is empty', () => {
    setup([]);

    expect(screen.getByText(/no saved locations yet/iu)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('lists every saved location with the temperature in its own units', () => {
    setup();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('article', { name: BERLIN.name })).toHaveTextContent('10°C');
    expect(screen.getByRole('article', { name: AUSTIN.name })).toHaveTextContent('86°F');
  });

  it('removes only the chosen location', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Remove Berlin, Germany' }));

    expect(screen.queryByRole('article', { name: BERLIN.name })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: AUSTIN.name })).toBeInTheDocument();
  });
});

describe('SavedLocations — refetching one item', () => {
  it('shows progress on that item, then its new reading', async () => {
    const forecast = deferred<Response>();
    const fetchMock = mockFetch({ forecast: () => forecast.promise });
    const { user, berlin, refreshBerlin } = setup();

    await user.click(refreshBerlin());

    expect(berlin().getByRole('status')).toHaveTextContent('Updating…');
    expect(refreshBerlin()).toBeDisabled();
    expect(screen.getAllByRole('status')).toHaveLength(1);

    forecast.resolve(jsonResponse(forecastBody(15.5, 61)));

    expect(await berlin().findByText('15.5°C')).toBeInTheDocument();
    expect(berlin().getByText('Light rain')).toBeInTheDocument();
    expect(berlin().queryByRole('status')).not.toBeInTheDocument();
    expect(refreshBerlin()).toBeEnabled();

    const requests = requestsTo(fetchMock, 'forecast');
    expect(requests).toHaveLength(1);
    expect(requests[0]?.searchParams.get('latitude')).toBe('52.52');
    expect(requests[0]?.searchParams.get('temperature_unit')).toBe('celsius');
  });

  it("asks for the weather in the location's own units", async () => {
    const fetchMock = mockFetch({ forecast: () => jsonResponse(forecastBody(90)) });
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Refresh Austin, United States' }));

    expect(await screen.findByText('90°F')).toBeInTheDocument();
    expect(requestsTo(fetchMock, 'forecast')[0]?.searchParams.get('temperature_unit')).toBe(
      'fahrenheit',
    );
  });

  it('sends a single request even when Refresh is double-clicked', async () => {
    const fetchMock = mockFetch({ forecast: () => deferred<Response>().promise });
    const { user, refreshBerlin } = setup();

    await user.dblClick(refreshBerlin());

    expect(requestsTo(fetchMock, 'forecast')).toHaveLength(1);
  });
});

describe('SavedLocations — refetch failures and cleanup', () => {
  it('shows a readable error next to the last known reading, and recovers on retry', async () => {
    let attempt = 0;
    mockFetch({
      forecast: () => {
        attempt += 1;
        return attempt === 1
          ? Promise.reject(new TypeError('Failed to fetch'))
          : jsonResponse(forecastBody(12));
      },
    });
    const { user, berlin, refreshBerlin } = setup();

    await user.click(refreshBerlin());

    expect(await berlin().findByRole('alert')).toHaveTextContent(
      'Could not reach the weather service. Check your connection and try again.',
    );
    expect(berlin().getByText('10°C')).toBeInTheDocument();

    await user.click(refreshBerlin());

    expect(await berlin().findByText('12°C')).toBeInTheDocument();
    expect(berlin().queryByRole('alert')).not.toBeInTheDocument();
  });

  it('cancels the request of a location that is removed while it is loading', async () => {
    const forecast = deferred<Response>();
    const fetchMock = mockFetch({ forecast: () => forecast.promise });
    const { user, refreshBerlin } = setup();

    await user.click(refreshBerlin());
    await user.click(screen.getByRole('button', { name: 'Remove Berlin, Germany' }));

    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    expect(screen.queryByRole('article', { name: BERLIN.name })).not.toBeInTheDocument();
  });
});
