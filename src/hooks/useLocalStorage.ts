import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

function readStoredValue<T>(key: string, initialValue: T, restore?: (stored: unknown) => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return initialValue;
    }
    const stored: unknown = JSON.parse(raw);
    return restore ? restore(stored) : (stored as T);
  } catch {
    // Storage is blocked or the value is not valid JSON: start from the initial value.
    return initialValue;
  }
}

/**
 * `useState` that survives a page reload: the value is read from `localStorage` once, on the first
 * render, and written back whenever it changes.
 *
 * Stored data is outside TypeScript's control (old app versions, manual edits), so pass `restore`
 * to validate or repair it before it becomes state.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  restore?: (stored: unknown) => T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => readStoredValue(key, initialValue, restore));

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is full or unavailable: the app keeps working from memory.
    }
  }, [key, value]);

  return [value, setValue];
}
