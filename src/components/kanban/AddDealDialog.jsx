import React, { useState, useMemo, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ETAPAS_FUNIL } from "@/lib/constants";
import { Calendar, CheckCheck, Filter } from "lucide-react";

const isSameDay = (isoDate, dateStr) => {
  if (!isoDate || !dateStr) return false;
  try {
    const d = new Date(isoDate);
    const sel = new Date(dateStr + "T00:00:00");
    return d.getFullYear() === sel.getFullYear() &&
      d.getMonth() === sel.getMonth() &&
      d.getDate() === sel.getDate();
  } catch {
    return false;
  }
};

export default function AddDealDialog({ open, onOpenChange, politicos, existingDealPoliticoIds, onAdd, dealStatuses }) {
  const [politicoId, setPoliticoId] = useState("");
  const [etapa, setEtapa] = useState("prospeccao");
  const [status, setStatus] = useState("");
  const [valor, setValor] = useState("");

  // Bulk filter state
  const [bulkMode, setBulkMode] = useState(false);
  const [dateFilter, setDateFilter] = useState("");
  const [dateType, setDateType] = useState("created"); // created | updated
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (open && dealStatuses?.length > 0 && !status) {
      setStatus(dealStatuses[0].nome);
    }
  }, [open, dealStatuses]);

  // Reset bulk state when dialog closes
  useEffect(() => {
    if (!open) {
      setBulkMode(false);
      setDateFilter("");
      setDateType("created");
      setSelectedIds([]);
      setPoliticoId("");
      setEtapa("prospeccao");
      setStatus(dealStatuses?.[0]?.nome || "");
      setValor("");
    }
  }, [open, dealStatuses]);

  const available = useMemo(
    () => politicos.filter((p) => !existingDealPoliticoIds.includes(p.id)),
    [politicos, existingDealPoliticoIds]
  );

  const filteredByDate = useMemo(() => {
    if (!bulkMode || !dateFilter) return available;
    return available.filter((p) => {
      const field = dateType === "created" ? p.created_date : p.updated_date;
      return isSameDay(field, dateFilter);
    });
  }, [available, bulkMode, dateFilter, dateType]);

  const allSelected = bulkMode && filteredByDate.length > 0 && selectedIds.length === filteredByDate.length;

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredByDate.map((p) => p.id));
    }
  };

  const handleSubmit = () => {
    if (bulkMode) {
      if (selectedIds.length === 0) return;
      onAdd({
        bulk: true,
        politico_ids: selectedIds,
        etapa_funil: etapa,
        deal_status: status || dealStatuses?.[0]?.nome || "nova",
        deal_valor: valor ? Number(valor) : null,
      });
    } else {
      if (!politicoId) return;
      onAdd({
        politico_id: politicoId,
        etapa_funil: etapa,
        deal_status: status || dealStatuses?.[0]?.nome || "nova",
        deal_valor: valor ? Number(valor) : null,
      });
    }
    onOpenChange(false);
  };

  const canSubmit = bulkMode ? selectedIds.length > 0 : politicoId && politicoId !== "none";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Adicionar ao Funil</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Mode toggle */}
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-1">
            <button
              type="button"
              onClick={() => setBulkMode(false)}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                !bulkMode ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Individual
            </button>
            <button
              type="button"
              onClick={() => setBulkMode(true)}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                bulkMode ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Filter className="mr-1 inline h-3.5 w-3.5" />
              Por Data (Massa)
            </button>
          </div>

          {bulkMode && (
            <div className="space-y-3 rounded-lg border border-border p-3">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Filtrar por</Label>
                <RadioGroup
                  value={dateType}
                  onValueChange={(v) => { setDateType(v); setSelectedIds([]); }}
                  className="flex gap-4"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="created" id="dt-created" />
                    <Label htmlFor="dt-created" className="cursor-pointer text-sm">Data de Criação</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="updated" id="dt-updated" />
                    <Label htmlFor="dt-updated" className="cursor-pointer text-sm">Data de Modificação</Label>
                  </div>
                </RadioGroup>
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  Data
                </Label>
                <Input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => { setDateFilter(e.target.value); setSelectedIds([]); }}
                />
              </div>
              {dateFilter && (
                <p className="text-xs text-muted-foreground">
                  {filteredByDate.length} político(s) encontrados (já no funil são excluídos)
                </p>
              )}
            </div>
          )}

          {/* Politician selection */}
          {!bulkMode ? (
            <div className="space-y-1.5">
              <Label>Político *</Label>
              <Select value={politicoId} onValueChange={setPoliticoId}>
                <SelectTrigger><SelectValue placeholder="Selecione um político" /></SelectTrigger>
                <SelectContent>
                  {available.length === 0 ? (
                    <SelectItem value="none" disabled>Todos já estão no funil</SelectItem>
                  ) : (
                    available.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nome}{p.cidade ? ` • ${p.cidade}` : ""}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Políticos *</Label>
                {filteredByDate.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={toggleSelectAll}
                    className="h-7 text-xs"
                  >
                    <CheckCheck className="mr-1 h-3.5 w-3.5" />
                    {allSelected ? "Desmarcar todos" : "Selecionar todos"}
                  </Button>
                )}
              </div>
              <div className="max-h-52 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
                {!dateFilter ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Selecione uma data para filtrar os políticos
                  </p>
                ) : filteredByDate.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Nenhum político encontrado para esta data
                  </p>
                ) : (
                  filteredByDate.map((p) => (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent"
                    >
                      <Checkbox
                        checked={selectedIds.includes(p.id)}
                        onCheckedChange={() => toggleSelect(p.id)}
                      />
                      <span className="flex-1 text-sm">
                        {p.nome}{p.cidade ? ` • ${p.cidade}` : ""}
                      </span>
                    </label>
                  ))
                )}
              </div>
              {selectedIds.length > 0 && (
                <p className="text-xs font-medium text-primary">
                  {selectedIds.length} selecionado(s)
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Etapa</Label>
              <Select value={etapa} onValueChange={setEtapa}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ETAPAS_FUNIL.map((e) => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(dealStatuses || []).map((s) => (
                    <SelectItem key={s.id} value={s.nome}>
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.cor }} />
                        {s.nome}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Valor (R$) {bulkMode && <span className="text-xs text-muted-foreground">(aplicado a todos)</span>}</Label>
            <Input type="number" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            {bulkMode
              ? `Adicionar ${selectedIds.length} ao Funil`
              : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}