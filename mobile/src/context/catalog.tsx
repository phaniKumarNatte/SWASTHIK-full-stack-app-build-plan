import { createContext, type ReactNode, use, useMemo } from 'react';
import { api } from '../api/client';
import { useQuery } from '../api/hooks';
import type { Area, Category } from '../api/types';

interface CatalogValue {
  categories: Category[];
  areas: Area[];
  isLoading: boolean;
  findCategory(slug: string): Category | undefined;
  reload(): Promise<void>;
}

const CatalogContext = createContext<CatalogValue | null>(null);

/** Categories and areas change rarely, so they load once and are shared by every screen. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, reload } = useQuery('catalog', async () => {
    const [categories, areas] = await Promise.all([
      api.get<Category[]>('/categories'),
      api.get<Area[]>('/areas'),
    ]);
    return { categories, areas };
  });
  const value = useMemo<CatalogValue>(() => {
    const bySlug = new Map(data?.categories.map((category) => [category.slug, category]));
    return {
      categories: data?.categories ?? [],
      areas: data?.areas ?? [],
      isLoading,
      findCategory: (slug) => bySlug.get(slug),
      reload,
    };
  }, [data, isLoading, reload]);
  return <CatalogContext value={value}>{children}</CatalogContext>;
}

export function useCatalog(): CatalogValue {
  const value = use(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside CatalogProvider');
  return value;
}
