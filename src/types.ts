export type Units = 'metric' | 'imperial';
export type Status = 'idle' | 'loading' | 'success' | 'error';

/** Cached weather reading. The temperature is always stored in Celsius, whatever the display units. */
export interface Weather {
  tempC: number;
  code: number;
  fetchedAt: number;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** Per-location, chosen at search time. */
  units: Units;
  /** Cached result of the last successful fetch. */
  weather?: Weather;
  /** Per-item fetch lifecycle. */
  status: Status;
  error?: string;
}

/** A successful search: a place together with its freshly fetched weather. */
export interface WeatherResult {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather: Weather;
}

export function isUnits(value: unknown): value is Units {
  return value === 'metric' || value === 'imperial';
}

export function isStatus(value: unknown): value is Status {
  return value === 'idle' || value === 'loading' || value === 'success' || value === 'error';
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
