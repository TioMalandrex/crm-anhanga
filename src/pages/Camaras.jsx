import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Building2, Search, Download, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { REGIOES, ESTADOS } from "@/lib/constants";
import CamaraCard from "@/components/camaras/CamaraCard";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { generateTemplate } from "@/lib/excelUtils";
import ImportModal from "@/components/importacao/ImportModal";

const emptyFilters = { busca: "", regiao: "", estado: "" };

export default function Camaras() {
  const [camaras, setCamaras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(emptyFilters);
  const [importOpen, setImportOpen] = useState(false);
  const { isAdmin } = useUserDataScope();

  useEffect(() => {
    base44.entities.Camara.list("nome", 500)
      .then(setCamaras)
      .finally(() => setLoading(false));
  }, []);

  const filtered = camaras.filter((c) => {
    if (filters.busca) {
      const q = filters.busca.toLowerCase();
      const match = [c.nome, c.cidade, c.presidente].filter(Boolean).some((v) => v.toLowerCase().includes(q));
      if (!match) return false;
    }
    if (filters.regiao && c.regiao !== filters.regiao) return false;
    if (filters.estado && c.estado !== filters.estado) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Câmaras de Vereadores</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? "Carregando..." : `${filtered.length} de ${camaras.length} câmara(s)`}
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
          {isAdmin && (
            <Button asChild>
              <Link to="/camaras/novo">
                <Plus className="h-4 w-4 mr-1" />
                Nova Câmara
              </Link>
            </Button>
          )}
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

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <Building2 className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <h3 className="mt-4 font-medium text-foreground">Nenhuma câmara encontrada</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {camaras.length === 0 ? "Comece cadastrando a primeira câmara." : "Tente ajustar os filtros."}
          </p>
          {camaras.length === 0 && isAdmin && (
            <Button asChild className="mt-4">
              <Link to="/camaras/novo">
                <Plus className="h-4 w-4 mr-1" />
                Cadastrar Câmara
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <CamaraCard key={c.id} camara={c} />
          ))}
        </div>
      )}

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        entityType="camara"
        onSuccess={() => {
          setLoading(true);
          base44.entities.Camara.list("nome", 500)
            .then(setCamaras)
            .finally(() => setLoading(false));
        }}
      />
    </div>
  );
}