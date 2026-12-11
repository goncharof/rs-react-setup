import { isRecord, isStatus, isUnits } from '../types';
import type { SavedLocation, Weather, WeatherResult } from '../types';

/** Everything that can happen to the saved-locations collection, named after the event. */
export type SavedLocationsAction =
  | { type: 'added'; result: WeatherResult }
  | { type: 'removed'; id: string }
  | { type: 'refetch_requested'; id: string }
  | { type: 'fetch_succeeded'; id: string; weather: Weather }
  | { type: 'fetch_failed'; id: string; error: string };

/**
 * Applies `update` to one location. Returns the very same array when nothing changed, so React can
 * skip the re-render (and no effect re-runs) for actions that turn out to be no-ops.
 */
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

/**
 * Pure state transitions for the saved list and each item's fetch lifecycle:
 * `idle → loading → success | error`, and from any settled state back to `loading` on a refetch.
 */
export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'added': {
      // A search result already carries fresh weather, so it enters the list as `success`.
      return state.some((location) => location.id === action.result.id)
        ? state
        : [...state, { ...action.result, status: 'success' }];
    }
    case 'removed': {
      return state.filter((location) => location.id !== action.id);
    }
    case 'refetch_requested': {
      // Already loading → no-op, so a double click can never start a second request.
      return updateLocation(state, action.id, (location) =>
        location.status === 'loading'
          ? location
          : { ...location, status: 'loading', error: undefined },
      );
    }
    case 'fetch_succeeded': {
      // Only an item that is still waiting accepts a response; anything else is stale.
      return updateLocation(state, action.id, (location) =>
        location.status === 'loading'
          ? { ...location, status: 'success', weather: action.weather, error: undefined }
          : location,
      );
    }
    case 'fetch_failed': {
      // The cached weather stays, so the user still sees the last known reading next to the error.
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

/**
 * Turns whatever came out of storage into a valid list: malformed entries are dropped, and an item
 * saved mid-request goes back to `idle` — no request survives a page reload.
 */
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
