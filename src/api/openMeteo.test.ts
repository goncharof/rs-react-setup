import {
  BERLIN,
  forecastBody,
  geocodingBody,
  jsonResponse,
  mockFetch,
  requestsTo,
} from '../test/mockFetch';
import { fetchCurrentWeather, geocodeCity, searchWeather, toErrorMessage } from './openMeteo';

const POINT = { latitude: 52.52, longitude: 13.41 };

describe('geocodeCity', () => {
  it('resolves a city name to a place', async () => {
    const fetchMock = mockFetch({ geocoding: () => jsonResponse(geocodingBody(BERLIN)) });

    await expect(geocodeCity('Berlin')).resolves.toEqual({
      id: '2950159',
      name: 'Berlin, Germany',
      latitude: 52.52437,
      longitude: 13.41053,
    });
    expect(requestsTo(fetchMock, 'geocoding')[0]?.searchParams.get('name')).toBe('Berlin');
  });

  it('uses the bare name when the country is unknown', async () => {
    mockFetch({
      geocoding: () => jsonResponse(geocodingBody({ name: 'Atlantis', latitude: 1, longitude: 2 })),
    });

    await expect(geocodeCity('Atlantis')).resolves.toMatchObject({ id: '1,2', name: 'Atlantis' });
  });

  it('explains that the city was not found when there are no matches', async () => {
    mockFetch({ geocoding: () => jsonResponse({ generationtime_ms: 0.1 }) });

    await expect(geocodeCity('Qwertyville')).rejects.toThrow(
      'No location found for "Qwertyville". Check the spelling and try again.',
    );
  });
});

describe('fetchCurrentWeather', () => {
  it('requests Celsius for metric units and returns the reading as is', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    const fetchMock = mockFetch({ forecast: () => jsonResponse(forecastBody(21.4, 2)) });

    await expect(fetchCurrentWeather(POINT, 'metric')).resolves.toEqual({
      tempC: 21.4,
      code: 2,
      fetchedAt: 1_700_000_000_000,
    });

    const [url] = requestsTo(fetchMock, 'forecast');
    expect(url?.searchParams.get('temperature_unit')).toBe('celsius');
    expect(url?.searchParams.get('latitude')).toBe('52.52');
    expect(url?.searchParams.get('longitude')).toBe('13.41');
  });

  it('requests Fahrenheit for imperial units and stores the reading in Celsius', async () => {
    const fetchMock = mockFetch({ forecast: () => jsonResponse(forecastBody(50)) });

    const weather = await fetchCurrentWeather(POINT, 'imperial');

    expect(weather.tempC).toBeCloseTo(10);
    expect(requestsTo(fetchMock, 'forecast')[0]?.searchParams.get('temperature_unit')).toBe(
      'fahrenheit',
    );
  });
});

describe('fetchCurrentWeather failures', () => {
  it('reports an HTTP error in plain words', async () => {
    mockFetch({ forecast: () => jsonResponse({ reason: 'boom' }, 500) });

    await expect(fetchCurrentWeather(POINT, 'metric')).rejects.toThrow(
      'The weather service responded with an error (500). Please try again later.',
    );
  });

  it('reports a network failure in plain words', async () => {
    mockFetch({ forecast: () => Promise.reject(new TypeError('Failed to fetch')) });

    await expect(fetchCurrentWeather(POINT, 'metric')).rejects.toThrow(
      'Could not reach the weather service. Check your connection and try again.',
    );
  });

  it('reports a body that is not JSON', async () => {
    mockFetch({ forecast: () => new Response('<html>oops</html>') });

    await expect(fetchCurrentWeather(POINT, 'metric')).rejects.toThrow(
      'The weather service returned an unexpected response. Please try again later.',
    );
  });

  it('reports a body with an unexpected shape', async () => {
    mockFetch({ forecast: () => jsonResponse({ current: { temperature_2m: 'warm' } }) });

    await expect(fetchCurrentWeather(POINT, 'metric')).rejects.toThrow(
      'The weather service returned an unexpected response. Please try again later.',
    );
  });

  it('passes an abort through instead of reporting it as a network failure', async () => {
    mockFetch({ forecast: () => jsonResponse(forecastBody(1)) });
    const controller = new AbortController();
    controller.abort();

    await expect(fetchCurrentWeather(POINT, 'metric', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});

describe('searchWeather', () => {
  it('combines the place and its weather into one result', async () => {
    mockFetch({
      geocoding: () => jsonResponse(geocodingBody(BERLIN)),
      forecast: () => jsonResponse(forecastBody(68, 0)),
    });

    const result = await searchWeather('berlin', 'imperial');

    expect(result).toMatchObject({
      id: '2950159:imperial',
      name: 'Berlin, Germany',
      latitude: 52.52437,
      longitude: 13.41053,
      units: 'imperial',
      weather: { code: 0 },
    });
    expect(result.weather.tempC).toBeCloseTo(20);
  });

  it('does not ask for the weather when the city is unknown', async () => {
    const fetchMock = mockFetch({ geocoding: () => jsonResponse(geocodingBody()) });

    await expect(searchWeather('Nowhere', 'metric')).rejects.toThrow(/no location found/iu);
    expect(requestsTo(fetchMock, 'forecast')).toHaveLength(0);
  });
});

describe('toErrorMessage', () => {
  it('unwraps the message of an error', () => {
    expect(toErrorMessage(new Error('Readable message'))).toBe('Readable message');
  });

  it('falls back to a generic message for anything else', () => {
    expect(toErrorMessage('nope')).toBe('Something went wrong. Please try again.');
    expect(toErrorMessage(new Error(''))).toBe('Something went wrong. Please try again.');
  });
});
