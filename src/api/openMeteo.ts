import { isRecord } from '../types';
import type { Units, Weather, WeatherResult } from '../types';
import { toCelsius } from '../utils/weather';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const NETWORK_ERROR = 'Could not reach the weather service. Check your connection and try again.';
const BAD_RESPONSE = 'The weather service returned an unexpected response. Please try again later.';
const UNKNOWN_ERROR = 'Something went wrong. Please try again.';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Place extends Coordinates {
  id: string;
  name: string;
}

/**
 * Every error thrown by this module carries a message that is safe to show to the user,
 * so the UI only has to unwrap it.
 */
export function toErrorMessage(error: unknown): string {
  return error instanceof Error && error.message !== '' ? error.message : UNKNOWN_ERROR;
}

async function requestJson(url: URL, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    // An aborted request is not a failure — let the caller see the original abort error.
    if (signal?.aborted) {
      throw error;
    }
    throw new Error(NETWORK_ERROR, { cause: error });
  }

  if (!response.ok) {
    throw new Error(
      `The weather service responded with an error (${response.status}). Please try again later.`,
    );
  }

  try {
    const body: unknown = await response.json();
    return body;
  } catch (error) {
    throw new Error(BAD_RESPONSE, { cause: error });
  }
}

/** Resolves a city name to the best-matching place. */
export async function geocodeCity(city: string, signal?: AbortSignal): Promise<Place> {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', city);
  url.searchParams.set('count', '1');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const data = await requestJson(url, signal);
  const results: unknown = isRecord(data) ? data.results : undefined;
  const match: unknown = Array.isArray(results) ? results[0] : undefined;

  if (
    !isRecord(match) ||
    typeof match.name !== 'string' ||
    typeof match.latitude !== 'number' ||
    typeof match.longitude !== 'number'
  ) {
    throw new Error(`No location found for "${city}". Check the spelling and try again.`);
  }

  const country = typeof match.country === 'string' ? match.country : undefined;

  return {
    id: String(match.id ?? `${match.latitude},${match.longitude}`),
    name: country ? `${match.name}, ${country}` : match.name,
    latitude: match.latitude,
    longitude: match.longitude,
  };
}

/** Fetches the current weather for a point, requesting the temperature in the given units. */
export async function fetchCurrentWeather(
  { latitude, longitude }: Coordinates,
  units: Units,
  signal?: AbortSignal,
): Promise<Weather> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('current', 'temperature_2m,weather_code');
  url.searchParams.set('temperature_unit', units === 'imperial' ? 'fahrenheit' : 'celsius');

  const data = await requestJson(url, signal);
  const current: unknown = isRecord(data) ? data.current : undefined;

  if (
    !isRecord(current) ||
    typeof current.temperature_2m !== 'number' ||
    typeof current.weather_code !== 'number'
  ) {
    throw new Error(BAD_RESPONSE);
  }

  return {
    tempC: toCelsius(current.temperature_2m, units),
    code: current.weather_code,
    fetchedAt: Date.now(),
  };
}

/** City name → place → current weather. */
export async function searchWeather(
  city: string,
  units: Units,
  signal?: AbortSignal,
): Promise<WeatherResult> {
  const place = await geocodeCity(city, signal);
  const weather = await fetchCurrentWeather(place, units, signal);

  return {
    // The same city saved in both unit systems is two separate entries.
    id: `${place.id}:${units}`,
    name: place.name,
    latitude: place.latitude,
    longitude: place.longitude,
    units,
    weather,
  };
}
