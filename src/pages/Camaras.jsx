import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Building2, Search, Download, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { REGIOES, ESTADOS } from "@/lib/constants";
import CamaraCard from "@/components/camaras/CamaraCard";
import ListPagination from "@/components/ui/ListPagination";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { usePaginatedQuery } from "@/lib/usePaginatedQuery";
import { generateTemplate } from "@/lib/excelUtils";
import ImportModal from "@/components/importacao/ImportModal";

const emptyFilters = { busca: "", regiao: "", estado: "" };
const SEARCH_FIELDS = ["nome", "cidade", "presidente"];
const PAGE_SIZE = 24;

export default function Camaras() {
  const [filters, setFilters] = useState(emptyFilters);
  const [importOpen, setImportOpen] = useState(false);
  const { isAdmin } = useUserDataScope();
  const queryClient = useQueryClient();

  const serverFilters = {};
  if (filters.regiao) serverFilters.regiao = filters.regiao;
  if (filters.estado) serverFilters.estado = filters.estado;

  const { data, total, currentPage, totalPages, setPage, isLoading, isFetching } = usePaginatedQuery({
    entity: base44.entities.Camara,
    queryKey: "camaras",
    serverFilters,
    textSearch: filters.busca,
    searchFields: SEARCH_FIELDS,
    sort: "nome",
    pageSize: PAGE_SIZE,
  });

  const hasActiveFilters = filters.busca || filters.regiao || filters.estado;

  const handleImportSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["camaras"] });
    setImportOpen(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Câmaras de Vereadores</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Carregando..." : `${total} câmara(s)`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => generateTemplate("camara")}>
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
            <Link to="/camaras/novo">
              <Plus className="h-4 w-4 mr-1" />
              Nova Câmara
            </Link>
          </Button>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Buscar</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={filters.busca} onChange={(e) => setFilters({ ...filters, busca: e.target.value })} placeholder="Cidade, nome, presidente..." className="pl-9" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Região</Label>
            <Select value={filters.regiao || "all"} onValueChange={(v) => setFilters({ ...filters, regiao: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {REGIOES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Estado</Label>
            <Select value={filters.estado || "all"} onValueChange={(v) => setFilters({ ...filters, estado: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {ESTADOS.map((e) => <SelectItem key={e.uf} value={e.uf}>{e.uf} — {e.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : total === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <Building2 className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <h3 className="mt-4 font-medium text-foreground">Nenhuma câmara encontrada</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasActiveFilters ? "Tente ajustar os filtros." : "Comece cadastrando a primeira câmara."}
          </p>
          {!hasActiveFilters && (
            <Button asChild className="mt-4">
              <Link to="/camaras/novo">
                <Plus className="h-4 w-4 mr-1" />
                Cadastrar Câmara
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
            {data.map((c) => (
              <CamaraCard key={c.id} camara={c} />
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

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        entityType="camara"
        onSuccess={handleImportSuccess}
      />
    </div>
  );
}