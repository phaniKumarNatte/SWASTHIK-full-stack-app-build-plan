import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';
import { api, toApiError } from '../api/client';
import { useI18n } from '../i18n';
import { useAuth } from './auth';
import { useToast } from './toast';

export type SavedKind = 'offers' | 'businesses';

interface SavedValue {
  /** Changes made in this session, which are newer than any list already on screen. */
  changes: ReadonlyMap<string, boolean>;
  /** Increases after each confirmed change, so the Saved tab knows to reload. */
  version: number;
  set(kind: SavedKind, id: string, saved: boolean): Promise<void>;
}

const SavedContext = createContext<SavedValue | null>(null);
const keyOf = (kind: SavedKind, id: string) => `${kind}:${id}`;

const NO_CHANGES: ReadonlyMap<string, boolean> = new Map();

export function SavedProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  // Changes belong to one account, so the next person on this phone never sees them.
  const [state, setState] = useState({ userId, changes: NO_CHANGES });
  const changes = state.userId === userId ? state.changes : NO_CHANGES;
  const [version, setVersion] = useState(0);
  const toast = useToast();
  const { errorText } = useI18n();

  const set = useCallback(
    async (kind: SavedKind, id: string, saved: boolean) => {
      const apply = (value: boolean) =>
        setState((previous) => ({
          userId,
          changes: new Map(previous.userId === userId ? previous.changes : NO_CHANGES).set(
            keyOf(kind, id),
            value,
          ),
        }));
      apply(saved);
      try {
        await (saved ? api.put(`/saved/${kind}/${id}`) : api.delete(`/saved/${kind}/${id}`));
        setVersion((n) => n + 1);
      } catch (err) {
        apply(!saved);
        toast(errorText(toApiError(err)));
      }
    },
    [toast, errorText, userId],
  );

  const value = useMemo(() => ({ changes, version, set }), [changes, version, set]);
  return <SavedContext value={value}>{children}</SavedContext>;
}

export function useSavedChanges(): SavedValue {
  const value = use(SavedContext);
  if (!value) throw new Error('useSavedChanges must be used inside SavedProvider');
  return value;
}

export function useSaved(kind: SavedKind, item: { id: string; isSaved: boolean }) {
  const { changes, set } = useSavedChanges();
  const isSaved = changes.get(keyOf(kind, item.id)) ?? item.isSaved;
  return { isSaved, toggle: () => set(kind, item.id, !isSaved) };
}
