import { renderHook, waitFor } from '@testing-library/react';
import { deferred } from '../test/mockApi';
import { useResource } from './useResource';

type Loader = (url: string, signal: AbortSignal) => Promise<string>;

describe('useResource', () => {
  it('is loading until the answer arrives', async () => {
    const answer = deferred<string>();
    const load = vi.fn<Loader>(() => answer.promise);

    const { result } = renderHook(() => useResource('/a', load));

    expect(result.current).toEqual({ status: 'loading' });
    expect(load).toHaveBeenCalledWith('/a', expect.any(AbortSignal));

    answer.resolve('A');

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'success', data: 'A' });
    });
  });

  it('returns a readable message when the loader fails', async () => {
    const load = vi.fn<Loader>(() => Promise.reject(new Error('No luck')));

    const { result } = renderHook(() => useResource('/a', load));

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'error', message: 'No luck' });
    });
  });
});

describe('useResource — requests', () => {
  it('does not request the same url again on re-render', async () => {
    const load = vi.fn<Loader>(() => Promise.resolve('A'));

    const { result, rerender } = renderHook(() => useResource('/a', load));
    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    rerender();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('aborts the request on unmount', () => {
    const load = vi.fn<Loader>(() => deferred<string>().promise);

    const { unmount } = renderHook(() => useResource('/a', load));
    unmount();

    expect(load.mock.calls[0]?.[1].aborted).toBe(true);
  });
});

describe('useResource — when the url changes', () => {
  it('goes back to loading for a new url and drops the late answer for the old one', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const load = vi.fn<Loader>((url) => (url === '/a' ? first.promise : second.promise));

    const { result, rerender } = renderHook(({ url }) => useResource(url, load), {
      initialProps: { url: '/a' },
    });
    rerender({ url: '/b' });

    expect(result.current).toEqual({ status: 'loading' });
    expect(load.mock.calls[0]?.[1].aborted).toBe(true);

    first.resolve('A');
    second.resolve('B');

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'success', data: 'B' });
    });
  });

  it('shows loading instead of the previous data while the next url loads', async () => {
    const second = deferred<string>();
    const load = vi.fn<Loader>((url) => (url === '/a' ? Promise.resolve('A') : second.promise));

    const { result, rerender } = renderHook(({ url }) => useResource(url, load), {
      initialProps: { url: '/a' },
    });
    await waitFor(() => {
      expect(result.current).toEqual({ status: 'success', data: 'A' });
    });
    rerender({ url: '/b' });

    expect(result.current).toEqual({ status: 'loading' });

    second.reject(new Error('Broken'));

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'error', message: 'Broken' });
    });
  });
});
