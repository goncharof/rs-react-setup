import { isRecord, isStatus, isUnits } from '../types';
import type { SavedLocation, Weather, WeatherResult } from '../types';

export type SavedLocationsAction =
  | { type: 'added'; result: WeatherResult }
  | { type: 'removed'; id: string }
  | { type: 'refetch_requested'; id: string }
  | { type: 'fetch_succeeded'; id: string; weather: Weather }
  | { type: 'fetch_failed'; id: string; error: string };

function updateLocation(
  state: SavedLocation[],
  id: string,
  update: (location: SavedLocation) => SavedLocation,
): SavedLocation[] {
  const current = state.find((location) => location.id === id);
  if (!current) {
    return state;
  }
  const next = update(current);
  return next === current
    ? state
    : state.map((location) => (location === current ? next : location));
}

export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'added': {
      return state.some((location) => location.id === action.result.id)
        ? state
        : [...state, { ...action.result, status: 'success' }];
    }
    case 'removed': {
      return state.filter((location) => location.id !== action.id);
    }
    case 'refetch_requested': {
      return updateLocation(state, action.id, (location) =>
        location.status === 'loading'
          ? location
          : { ...location, status: 'loading', error: undefined },
      );
    }
    case 'fetch_succeeded': {
      return updateLocation(state, action.id, (location) =>
        location.status === 'loading'
          ? { ...location, status: 'success', weather: action.weather, error: undefined }
          : location,
      );
    }
    case 'fetch_failed': {
      return updateLocation(state, action.id, (location) =>
        location.status === 'loading'
          ? { ...location, status: 'error', error: action.error }
          : location,
      );
    }
    default: {
      return state;
    }
  }
}

function isWeather(value: unknown): value is Weather {
  return (
    isRecord(value) &&
    typeof value.tempC === 'number' &&
    typeof value.code === 'number' &&
    typeof value.fetchedAt === 'number'
  );
}

function isSavedLocation(value: unknown): value is SavedLocation {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    isUnits(value.units) &&
    isStatus(value.status) &&
    (value.weather === undefined || isWeather(value.weather)) &&
    (value.error === undefined || typeof value.error === 'string')
  );
}

export function restoreSavedLocations(stored: unknown): SavedLocation[] {
  if (!Array.isArray(stored)) {
    return [];
  }
  const items: unknown[] = stored;
  const restored: SavedLocation[] = [];
  for (const item of items) {
    if (isSavedLocation(item)) {
      restored.push(item.status === 'loading' ? { ...item, status: 'idle' } : item);
    }
  }
  return restored;
}
