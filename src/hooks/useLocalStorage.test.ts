import { act, renderHook } from '@testing-library/react';
import { useLocalStorage } from './useLocalStorage';

const KEY = 'test-key';

function storedValue(): unknown {
  const raw = window.localStorage.getItem(KEY);
  return raw === null ? undefined : JSON.parse(raw);
}

function onlyNumbers(stored: unknown): number[] {
  return Array.isArray(stored) ? stored.filter((item) => typeof item === 'number') : [];
}

describe('useLocalStorage — reading', () => {
  it('starts from the initial value when nothing is stored', () => {
    const { result } = renderHook(() => useLocalStorage(KEY, ['a']));

    expect(result.current[0]).toEqual(['a']);
  });

  it('starts from the stored value when there is one', () => {
    window.localStorage.setItem(KEY, JSON.stringify(['stored']));

    const { result } = renderHook(() => useLocalStorage<string[]>(KEY, []));

    expect(result.current[0]).toEqual(['stored']);
  });

  it('falls back to the initial value when the stored value is not valid JSON', () => {
    window.localStorage.setItem(KEY, '{not json');

    const { result } = renderHook(() => useLocalStorage(KEY, 'fallback'));

    expect(result.current[0]).toBe('fallback');
  });

  it('lets the caller validate what comes out of storage', () => {
    window.localStorage.setItem(KEY, JSON.stringify([1, 'two', 3]));
    const { result } = renderHook(() => useLocalStorage<number[]>(KEY, [], onlyNumbers));

    expect(result.current[0]).toEqual([1, 3]);
  });

  it('falls back to the initial value when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    const { result } = renderHook(() => useLocalStorage(KEY, 'fallback'));

    expect(result.current[0]).toBe('fallback');
  });
});

describe('useLocalStorage — writing', () => {
  it('persists a new value', () => {
    const { result } = renderHook(() => useLocalStorage(KEY, 0));

    act(() => {
      result.current[1](5);
    });

    expect(result.current[0]).toBe(5);
    expect(storedValue()).toBe(5);
  });

  it('supports functional updates, like useState', () => {
    const { result } = renderHook(() => useLocalStorage<string[]>(KEY, ['a']));

    act(() => {
      result.current[1]((previous) => [...previous, 'b']);
    });

    expect(storedValue()).toEqual(['a', 'b']);
  });

  it('restores the persisted value after a remount, as on a page reload', () => {
    const first = renderHook(() => useLocalStorage(KEY, 'initial'));
    act(() => {
      first.result.current[1]('changed');
    });
    first.unmount();

    const second = renderHook(() => useLocalStorage(KEY, 'initial'));

    expect(second.result.current[0]).toBe('changed');
  });

  it('keeps working in memory when storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const { result } = renderHook(() => useLocalStorage(KEY, 0));

    act(() => {
      result.current[1](1);
    });

    expect(result.current[0]).toBe(1);
  });
});
