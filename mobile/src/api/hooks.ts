import { useCallback, useEffect, useRef, useState } from 'react';
import { type ApiError, toApiError } from './client';
import type { Page } from './types';

interface QueryState<T> {
  key: string | null;
  data: T | null;
  error: ApiError | null;
}

/**
 * Loads data whenever `key` changes. A null key means "not ready yet". Results that arrive after
 * the key has changed are discarded.
 */
export function useQuery<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<QueryState<T>>({ key: null, data: null, error: null });
  const [isRefreshing, setRefreshing] = useState(false);
  const loadRef = useRef(load);
  const keyRef = useRef(key);
  useEffect(() => {
    loadRef.current = load;
    keyRef.current = key;
  });

  const run = useCallback(async (forKey: string) => {
    try {
      const data = await loadRef.current();
      if (keyRef.current === forKey) setState({ key: forKey, data, error: null });
    } catch (err) {
      if (keyRef.current !== forKey) return;
      setState((previous) => ({
        key: forKey,
        data: previous.key === forKey ? previous.data : null,
        error: toApiError(err),
      }));
    }
  }, []);

  useEffect(() => {
    if (key !== null) void run(key);
  }, [key, run]);

  const reload = useCallback(async () => {
    if (keyRef.current === null) return;
    setRefreshing(true);
    await run(keyRef.current);
    setRefreshing(false);
  }, [run]);

  const isCurrent = key !== null && state.key === key;
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : null,
    isLoading: !isCurrent,
    isRefreshing,
    reload,
    setData: useCallback((data: T) => setState((previous) => ({ ...previous, data })), []),
  };
}

/** Cursor-based list with pull-to-refresh and load-more. */
export function usePaged<T extends { id: string }>(
  key: string | null,
  load: (cursor: string | undefined) => Promise<Page<T>>,
) {
  const first = useQuery(key, () => load(undefined));
  const [more, setMore] = useState<{ base: Page<T> | null; pages: Page<T>[] }>({
    base: null,
    pages: [],
  });
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  const loadingMore = useRef(false);

  // Extra pages belong to one particular first page; a refresh drops them.
  const pages = more.base === first.data ? more.pages : [];
  const last = pages.at(-1) ?? first.data;

  const loadMore = async () => {
    const base = first.data;
    if (!base || !last?.nextCursor || loadingMore.current) return;
    loadingMore.current = true;
    setMoreError(null);
    try {
      const next = await load(last.nextCursor);
      setMore({ base, pages: [...pages, next] });
    } catch (err) {
      setMoreError(toApiError(err));
    } finally {
      loadingMore.current = false;
    }
  };

  const seen = new Set<string>();
  const items = [first.data, ...pages]
    .flatMap((page) => page?.items ?? [])
    .filter((item) => !seen.has(item.id) && seen.add(item.id));

  return { ...first, items, hasMore: !!last?.nextCursor, loadMore, moreError };
}
