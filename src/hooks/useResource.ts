import { useEffect, useState } from 'react';
import { toErrorMessage } from '../api/characters';

export type Resource<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

type Settled<T> = Exclude<Resource<T>, { status: 'loading' }>;

type Loader<T> = (url: string, signal: AbortSignal) => Promise<T>;

const LOADING = { status: 'loading' } as const;

export function useResource<T>(url: string, load: Loader<T>): Resource<T> {
  const [answer, setAnswer] = useState<{ url: string; result: Settled<T> } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    load(url, signal).then(
      (data) => {
        if (!signal.aborted) {
          setAnswer({ url, result: { status: 'success', data } });
        }
      },
      (error: unknown) => {
        if (!signal.aborted) {
          setAnswer({ url, result: { status: 'error', message: toErrorMessage(error) } });
        }
      },
    );

    return () => {
      controller.abort();
    };
  }, [url, load]);

  return answer?.url === url ? answer.result : LOADING;
}
