import { useQuery } from "@tanstack/react-query";
import { fetchAll, fetchAllFiltered } from "./entityPagination";

/**
 * Cache compartilhado de entidades completas via React Query.
 * A queryKey segue o mesmo formato do usePaginatedQuery ([queryKey, filterKey, sort])
 * para que páginas de listagem, Dashboard e Kanban compartilhem o mesmo cache.
 */
export function useCachedAll({ entity, queryKey, sort = "-created_date", enabled = true }) {
  return useQuery({
    queryKey: [queryKey, "{}", sort],
    queryFn: () => fetchAll(entity, sort, 5000),
    enabled,
    staleTime: 60000,
  });
}

export function useCachedFiltered({
  entity,
  queryKey,
  filters = {},
  sort = "-created_date",
  enabled = true,
}) {
  return useQuery({
    queryKey: [queryKey, JSON.stringify(filters), sort],
    queryFn: () => fetchAllFiltered(entity, filters, sort, 5000),
    enabled,
    staleTime: 60000,
  });
}