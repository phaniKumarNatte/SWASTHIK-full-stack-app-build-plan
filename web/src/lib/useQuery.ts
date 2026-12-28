import { type DependencyList, useCallback, useEffect, useRef, useState } from 'react';
import { type ApiError, toApiError } from '../api/errors';

interface QueryState<T> {
  data: T | undefined;
  error: ApiError | undefined;
  loading: boolean;
}

/** Loads data when `deps` change. Answers to superseded requests are ignored. */
export function useQuery<T>(load: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<QueryState<T>>({
    data: undefined,
    error: undefined,
    loading: true,
  });
  const latest = useRef(0);
  // The caller lists what `load` depends on.
  // oxlint-disable-next-line react-hooks/exhaustive-deps, react/use-memo
  const loader = useCallback(load, deps);

  const reload = useCallback(async () => {
    latest.current += 1;
    const request = latest.current;
    setState((previous) => ({ ...previous, error: undefined, loading: true }));
    try {
      const data = await loader();
      if (request === latest.current) setState({ data, error: undefined, loading: false });
    } catch (error) {
      if (request === latest.current) {
        setState({ data: undefined, error: toApiError(error), loading: false });
      }
    }
  }, [loader]);

  useEffect(() => {
    // Loading from the server is synchronizing with an external system.
    // oxlint-disable-next-line react/set-state-in-effect
    void reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  const setData = useCallback(
    (data: T) => setState({ data, error: undefined, loading: false }),
    [],
  );
  return { ...state, reload, setData };
}

interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** A cursor-paged list that grows with `loadMore`. */
export function usePages<T>(
  load: (cursor: string | undefined) => Promise<Page<T>>,
  deps: DependencyList,
) {
  const first = useQuery(() => load(undefined), deps);
  const { data, setData } = first;
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError>();
  const current = useRef(data);
  useEffect(() => {
    current.current = data;
  }, [data]);

  const loadMore = async () => {
    if (!data?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(undefined);
    try {
      const next = await load(data.nextCursor);
      // Skip if the filter changed while this page was loading.
      if (current.current === data) {
        setData({ items: [...data.items, ...next.items], nextCursor: next.nextCursor });
      }
    } catch (error) {
      setMoreError(toApiError(error));
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    items: data?.items,
    loading: first.loading,
    error: first.error,
    reload: first.reload,
    hasMore: !!data?.nextCursor,
    loadingMore,
    moreError,
    loadMore,
  };
}

export type Pages<T> = ReturnType<typeof usePages<T>>;

/** Delays a fast-changing value, e.g. a search box. */
export function useDebounced<T>(value: T, delayMs = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
