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
    return initialValue;
  }
}

function writeStoredValue(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  restore?: (stored: unknown) => T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => readStoredValue(key, initialValue, restore));

  useEffect(() => {
    writeStoredValue(key, value);
  }, [key, value]);

  return [value, setValue];
}
