import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, Users, Download, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PoliticoCard from "@/components/politicos/PoliticoCard";
import PoliticoFilters from "@/components/politicos/PoliticoFilters";
import { calcularStatusPolitico } from "@/lib/politicoUtils";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { generateTemplate } from "@/lib/excelUtils";
import ImportModal from "@/components/importacao/ImportModal";
import { fetchAll } from "@/lib/entityPagination";

const emptyFilters = { busca: "", cargo: "", regiao: "", estado: "", nivel_interesse: "", partido: "", status: "" };

export default function Politicos() {
  const [politicos, setPoliticos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(emptyFilters);
  const [importOpen, setImportOpen] = useState(false);
  const { isAdmin } = useUserDataScope();

  useEffect(() => {
    fetchAll(base44.entities.Politico, "nome")
      .then(setPoliticos)
      .finally(() => setLoading(false));
  }, []);

  const filtered = politicos.filter((p) => {
    if (filters.busca) {
      const q = filters.busca.toLowerCase();
      const match = [p.nome, p.cidade, p.partido, p.email, p.estado].filter(Boolean).some((v) => v.toLowerCase().includes(q));
      if (!match) return false;
    }
    if (filters.cargo && p.cargo !== filters.cargo) return false;
    if (filters.regiao && p.regiao !== filters.regiao) return false;
    if (filters.estado && p.estado !== filters.estado) return false;
    if (filters.nivel_interesse && p.nivel_interesse !== filters.nivel_interesse) return false;
    if (filters.partido && p.partido !== filters.partido) return false;
    if (filters.status && calcularStatusPolitico(p) !== filters.status) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Políticos</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? "Carregando..." : `${filtered.length} de ${politicos.length} político(s)`}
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
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <h3 className="mt-4 font-medium text-foreground">Nenhum político encontrado</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {politicos.length === 0 ? "Comece cadastrando seu primeiro político." : "Tente ajustar os filtros."}
            </p>
            {politicos.length === 0 && (
              <Button asChild className="mt-4">
                <Link to="/politicos/novo">
                  <Plus className="h-4 w-4 mr-1" />
                  Cadastrar Político
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <PoliticoCard key={p.id} politico={p} />
            ))}
          </div>
        )}
      </div>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        entityType="politico"
        onSuccess={() => {
          setLoading(true);
          fetchAll(base44.entities.Politico, "nome")
            .then(setPoliticos)
            .finally(() => setLoading(false));
        }}
      />
    </div>
  );
}