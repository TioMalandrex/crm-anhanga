import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Search, CalendarCheck, FileDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO } from "@/lib/constants";
import { gerarRelatorioAtendimentosPDF } from "@/lib/relatorioAtendimentos";
import AtendimentoList from "@/components/atendimentos/AtendimentoList";
import AtendimentoForm from "@/components/atendimentos/AtendimentoForm";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { fetchAll, fetchAllFiltered } from "@/lib/entityPagination";

export default function Atendimentos() {
  const [atendimentos, setAtendimentos] = useState([]);
  const [politicos, setPoliticos] = useState([]);
  const [politicoMap, setPoliticoMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({ busca: "", tipo: "", status: "" });
  const { toast } = useToast();

  const handleGerarPDF = () => {
    if (!filtered.length) {
      toast({ title: "Nenhum atendimento para gerar relatório.", variant: "destructive" });
      return;
    }
    try {
      gerarRelatorioAtendimentosPDF(filtered, politicoMap, filters);
      toast({ title: "Relatório PDF gerado com sucesso!" });
    } catch (err) {
      toast({ title: "Erro ao gerar relatório", variant: "destructive" });
    }
  };

  const { isAdmin, colaboradorId } = useUserDataScope();

  const loadData = () => {
    const atendimentosPromise = isAdmin
      ? fetchAll(base44.entities.Atendimento, "-data")
      : fetchAllFiltered(base44.entities.Atendimento, { colaborador_id: colaboradorId }, "-data");
    const politicosPromise = isAdmin
      ? fetchAll(base44.entities.Politico, "nome")
      : fetchAllFiltered(base44.entities.Politico, { colaborador_id: colaboradorId }, "nome");
    Promise.all([atendimentosPromise, politicosPromise])
      .then(([a, p]) => {
        setAtendimentos(a);
        setPoliticos(p);
        setPoliticoMap(Object.fromEntries(p.map((x) => [x.id, x.nome])));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (data) => {
    setSubmitting(true);
    try {
      await base44.entities.Atendimento.create(data);
      toast({ title: "Atendimento registrado com sucesso!" });
      setDialogOpen(false);
      loadData();
    } catch (err) {
      toast({ title: "Erro ao registrar atendimento", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = atendimentos.filter((a) => {
    if (filters.busca) {
      const q = filters.busca.toLowerCase();
      const nome = politicoMap[a.politico_id] || "";
      if (![a.assunto, a.descricao, a.responsavel, nome].filter(Boolean).some((v) => v.toLowerCase().includes(q))) return false;
    }
    if (filters.tipo && a.tipo !== filters.tipo) return false;
    if (filters.status && a.status !== filters.status) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Atendimentos</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? "Carregando..." : `${filtered.length} de ${atendimentos.length} atendimento(s)`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleGerarPDF} disabled={loading}>
            <FileDown className="h-4 w-4 mr-1" />
            Relatório PDF
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Novo Atendimento
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Buscar</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={filters.busca} onChange={(e) => setFilters({ ...filters, busca: e.target.value })} placeholder="Assunto, político..." className="pl-9" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Select value={filters.tipo || "all"} onValueChange={(v) => setFilters({ ...filters, tipo: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {TIPOS_ATENDIMENTO.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={filters.status || "all"} onValueChange={(v) => setFilters({ ...filters, status: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {STATUS_ATENDIMENTO.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <AtendimentoList atendimentos={filtered} politicoMap={politicoMap} showPoliticoName onChanged={loadData} />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle>Novo Atendimento</DialogTitle>
          </DialogHeader>
          <AtendimentoForm
            onSubmit={handleCreate}
            isSubmitting={submitting}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}