import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Data-fetch hook with loading / error / refresh state.
 * fetcher: () => Promise<data>
 * deps: dependency array (re-runs on change)
 */
export const useFetch = (fetcher, deps = [], { immediate = true } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetcherRef.current();
      if (mounted.current) setData(res);
      return res;
    } catch (err) {
      if (mounted.current) setError(err?.message || 'Something went wrong.');
      return null;
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (immediate) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, refresh: run, setData };
};

/** Imperative async action wrapper (returns [execute, {loading,error}]). */
export const useAsyncAction = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (fn) => {
    setLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message = err?.message || 'Something went wrong.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return [execute, { loading, error, setError }];
};

export default useFetch;
