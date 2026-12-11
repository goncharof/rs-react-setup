import { useEffect, useReducer } from 'react';
import type { Dispatch } from 'react';
import { restoreSavedLocations, savedLocationsReducer } from '../state/savedLocations';
import type { SavedLocationsAction } from '../state/savedLocations';
import type { SavedLocation } from '../types';
import { useLocalStorage } from './useLocalStorage';

export const SAVED_LOCATIONS_KEY = 'weather-dashboard:saved-locations';

const NO_LOCATIONS: SavedLocation[] = [];

/**
 * The saved-locations collection. The reducer owns every state transition; `useLocalStorage`
 * supplies the starting list and receives a copy of each new state, so the list survives a reload.
 */
export function useSavedLocations(): [SavedLocation[], Dispatch<SavedLocationsAction>] {
  const [stored, setStored] = useLocalStorage(
    SAVED_LOCATIONS_KEY,
    NO_LOCATIONS,
    restoreSavedLocations,
  );
  const [locations, dispatch] = useReducer(savedLocationsReducer, stored);

  useEffect(() => {
    setStored(locations);
  }, [locations, setStored]);

  return [locations, dispatch];
}
