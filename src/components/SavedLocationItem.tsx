import { useEffect } from 'react';
import type { Dispatch } from 'react';
import { fetchCurrentWeather, toErrorMessage } from '../api/openMeteo';
import type { SavedLocationsAction } from '../state/savedLocations';
import type { SavedLocation } from '../types';
import { WeatherCard } from './WeatherCard';

interface ItemStatusProps {
  location: SavedLocation;
}

function ItemStatus({ location }: ItemStatusProps) {
  if (location.status === 'loading') {
    return (
      <output className="status">
        <span className="spinner" aria-hidden="true" />
        Updating…
      </output>
    );
  }
  if (location.status === 'error') {
    return (
      <p className="error" role="alert">
        {location.error ?? 'Could not update the weather. Please try again.'}
      </p>
    );
  }
  return null;
}

interface ItemActionsProps {
  name: string;
  isLoading: boolean;
  onRefresh: () => void;
  onRemove: () => void;
}

function ItemActions({ name, isLoading, onRefresh, onRemove }: ItemActionsProps) {
  return (
    <div className="actions">
      <button
        type="button"
        className="button"
        aria-label={`Refresh ${name}`}
        disabled={isLoading}
        onClick={onRefresh}
      >
        Refresh
      </button>
      <button
        type="button"
        className="button button--danger"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
      >
        Remove
      </button>
    </div>
  );
}

interface SavedLocationItemProps {
  location: SavedLocation;
  dispatch: Dispatch<SavedLocationsAction>;
}

export function SavedLocationItem({ location, dispatch }: SavedLocationItemProps) {
  const { id, name, latitude, longitude, units, status } = location;

  // The reducer decides *that* this item is loading; the effect makes the request actually happen.
  // It starts only on the transition into `loading`, so one refetch is exactly one request.
  useEffect(() => {
    if (status !== 'loading') {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;

    fetchCurrentWeather({ latitude, longitude }, units, signal).then(
      (weather) => {
        if (!signal.aborted) {
          dispatch({ type: 'fetch_succeeded', id, weather });
        }
      },
      (error: unknown) => {
        if (!signal.aborted) {
          dispatch({ type: 'fetch_failed', id, error: toErrorMessage(error) });
        }
      },
    );

    // Removing the item unmounts it, which cancels its request: nothing is dispatched afterwards.
    return () => {
      controller.abort();
    };
  }, [status, id, latitude, longitude, units, dispatch]);

  return (
    <li className="saved-list__item">
      <WeatherCard name={name} units={units} weather={location.weather}>
        <ItemStatus location={location} />
        <ItemActions
          name={name}
          isLoading={status === 'loading'}
          onRefresh={() => dispatch({ type: 'refetch_requested', id })}
          onRemove={() => dispatch({ type: 'removed', id })}
        />
      </WeatherCard>
    </li>
  );
}
