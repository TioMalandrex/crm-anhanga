import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAll, fetchAllFiltered } from "./entityPagination";

/**
 * Hook de listagem paginada com filtros no servidor + cache React Query.
 *
 * - serverFilters: campos de match exato enviados ao servidor (entity.filter)
 * - textSearch + searchFields: busca textual aplicada em memória sobre o conjunto filtrado
 * - clientFilter + clientFilterKey: filtro computado em memória (ex.: status derivado);
 *   clientFilterKey é uma string que muda quando o filtro muda (controla memoização)
 * - Paginação em memória (slice) de `pageSize` itens por página
 * - Cache compartilhado entre páginas via queryKey consistente: [queryKey, filterKey, sort]
 *
 * Retorna { data, allFiltered, total, currentPage, totalPages, setPage, isLoading, isFetching }
 */
export function usePaginatedQuery({
  entity,
  queryKey,
  serverFilters = {},
  textSearch = "",
  searchFields = [],
  clientFilter,
  clientFilterKey = "",
  sort = "-created_date",
  pageSize = 24,
  enabled = true,
}) {
  const [page, setPage] = useState(1);
  const filterKey = JSON.stringify(serverFilters);

  // Reseta para página 1 ao mudar filtros ou busca
  useEffect(() => {
    setPage(1);
  }, [filterKey, textSearch, clientFilterKey]);

  const hasServerFilters = Object.keys(serverFilters).length > 0;
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [queryKey, filterKey, sort],
    queryFn: () =>
      hasServerFilters
        ? fetchAllFiltered(entity, serverFilters, sort, 5000)
        : fetchAll(entity, sort, 5000),
    enabled,
    staleTime: 60000,
  });

  const searchKey = searchFields.join(",");
  const filtered = useMemo(() => {
    if (!data) return [];
    let result = data;
    if (textSearch) {
      const q = textSearch.toLowerCase();
      result = result.filter((item) =>
        searchFields.some((f) => String(item[f] || "").toLowerCase().includes(q))
      );
    }
    if (clientFilter) {
      result = result.filter(clientFilter);
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, textSearch, clientFilterKey, searchKey]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageData = filtered.slice(start, start + pageSize);

  return {
    data: pageData,
    allFiltered: filtered,
    total,
    currentPage,
    totalPages,
    setPage,
    isLoading,
    isFetching,
  };
}