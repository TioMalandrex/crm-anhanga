import React, { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, Users, Download, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import PoliticoCard from "@/components/politicos/PoliticoCard";
import PoliticoFilters from "@/components/politicos/PoliticoFilters";
import ListPagination from "@/components/ui/ListPagination";
import { calcularStatusPolitico } from "@/lib/politicoUtils";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { usePaginatedQuery } from "@/lib/usePaginatedQuery";
import { generateTemplate } from "@/lib/excelUtils";
import ImportModal from "@/components/importacao/ImportModal";

const emptyFilters = { busca: "", cargo: "", regiao: "", estado: "", nivel_interesse: "", partido: "", status: "" };
const SEARCH_FIELDS = ["nome", "cidade", "partido", "email", "estado"];
const PAGE_SIZE = 24;

export default function Politicos() {
  const [filters, setFilters] = useState(emptyFilters);
  const [importOpen, setImportOpen] = useState(false);
  const { isAdmin } = useUserDataScope();
  const queryClient = useQueryClient();

  const serverFilters = {};
  if (filters.cargo) serverFilters.cargo = filters.cargo;
  if (filters.regiao) serverFilters.regiao = filters.regiao;
  if (filters.estado) serverFilters.estado = filters.estado;
  if (filters.nivel_interesse) serverFilters.nivel_interesse = filters.nivel_interesse;
  if (filters.partido) serverFilters.partido = filters.partido;

  const clientFilter = useCallback(
    (p) => !filters.status || calcularStatusPolitico(p) === filters.status,
    [filters.status]
  );

  const { data, total, currentPage, totalPages, setPage, isLoading, isFetching } = usePaginatedQuery({
    entity: base44.entities.Politico,
    queryKey: "politicos",
    serverFilters,
    textSearch: filters.busca,
    searchFields: SEARCH_FIELDS,
    clientFilter,
    clientFilterKey: filters.status,
    sort: "nome",
    pageSize: PAGE_SIZE,
  });

  const hasActiveFilters =
    filters.busca || filters.cargo || filters.regiao || filters.estado || filters.nivel_interesse || filters.partido || filters.status;

  const handleImportSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["politicos"] });
    setImportOpen(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Políticos</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Carregando..." : `${total} político(s)`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => generateTemplate("politico")}>
            <Download className="h-4 w-4 mr-1" />
            Baixar Modelo
          </Button>
          {isAdmin && (
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4 mr-1" />
              Importar Excel
            </Button>
          )}
          <Button asChild>
            <Link to="/politicos/novo">
              <Plus className="h-4 w-4 mr-1" />
              Novo Político
            </Link>
          </Button>
        </div>
      </div>

      <PoliticoFilters filters={filters} onChange={setFilters} onClear={() => setFilters(emptyFilters)} />

      <div className="mt-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
          </div>
        ) : total === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <h3 className="mt-4 font-medium text-foreground">Nenhum político encontrado</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasActiveFilters ? "Tente ajustar os filtros." : "Comece cadastrando seu primeiro político."}
            </p>
            {!hasActiveFilters && (
              <Button asChild className="mt-4">
                <Link to="/politicos/novo">
                  <Plus className="h-4 w-4 mr-1" />
                  Cadastrar Político
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <>
            {isFetching && (
              <div className="mb-3 flex justify-end">
                <span className="text-xs text-muted-foreground">Atualizando...</span>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.map((p) => (
                <PoliticoCard key={p.id} politico={p} />
              ))}
            </div>
            <ListPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
              total={total}
              pageSize={PAGE_SIZE}
            />
          </>
        )}
      </div>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        entityType="politico"
        onSuccess={handleImportSuccess}
      />
    </div>
  );
}