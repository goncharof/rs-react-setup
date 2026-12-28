import { safeLocalStorage } from './storage';

function denyAccess(): never {
  throw new DOMException('Access is denied.', 'SecurityError');
}

describe('safeLocalStorage — working storage', () => {
  it('reads what it wrote', () => {
    expect(safeLocalStorage.setItem('key', 'value')).toBe(true);
    expect(safeLocalStorage.getItem('key')).toBe('value');
  });

  it('returns null for a key that was never written', () => {
    expect(safeLocalStorage.getItem('missing')).toBeNull();
  });

  it('removes a value', () => {
    safeLocalStorage.setItem('key', 'value');

    expect(safeLocalStorage.removeItem('key')).toBe(true);
    expect(localStorage.getItem('key')).toBeNull();
  });
});

describe('safeLocalStorage — unavailable storage', () => {
  beforeEach(() => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denyAccess);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denyAccess);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(denyAccess);
  });

  it('reads null instead of throwing', () => {
    expect(safeLocalStorage.getItem('key')).toBeNull();
  });

  it('reports a failed write instead of throwing', () => {
    expect(safeLocalStorage.setItem('key', 'value')).toBe(false);
  });

  it('reports a failed removal instead of throwing', () => {
    expect(safeLocalStorage.removeItem('key')).toBe(false);
  });
});
