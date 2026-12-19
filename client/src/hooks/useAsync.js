import { useCallback, useEffect, useRef, useState } from 'react';

const initialState = { status: 'idle', data: null, error: null };

/**
 * Runs an async action and exposes one consistent state machine for lists and
 * forms: `loading`, `success`, `empty` or `error`.
 *
 * @template T
 * @param {(...args: any[]) => Promise<T>} asyncFn
 * @param {{ immediate?: boolean }} [options] runs once on mount when immediate
 * @returns {{
 *   status: 'idle'|'loading'|'success'|'empty'|'error',
 *   data: T|null,
 *   error: any,
 *   loading: boolean,
 *   run: (...args: any[]) => Promise<T>,
 *   reset: () => void
 * }}
 */
export function useAsync(asyncFn, { immediate = false } = {}) {
  const [state, setState] = useState(initialState);
  const requestId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, []);

  const run = useCallback(
    async (...args) => {
      requestId.current += 1;
      const id = requestId.current;
      setState((previous) => ({ ...previous, status: 'loading', error: null }));

      try {
        const data = await asyncFn(...args);
        if (mounted.current && requestId.current === id) {
          const isEmpty = Array.isArray(data) && data.length === 0;
          setState({ status: isEmpty ? 'empty' : 'success', data, error: null });
        }
        return data;
      } catch (error) {
        if (mounted.current && requestId.current === id) {
          setState({ status: 'error', data: null, error });
        }
        throw error;
      }
    },
    [asyncFn]
  );

  const reset = useCallback(() => {
    requestId.current += 1;
    setState(initialState);
  }, []);

  useEffect(() => {
    if (immediate) run().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    ...state,
    loading: state.status === 'loading',
    run,
    reset,
  };
}

export default useAsync;
