import React, { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ETAPAS_FUNIL } from "@/lib/constants";

export default function AddDealDialog({ open, onOpenChange, politicos, existingDealPoliticoIds, onAdd, dealStatuses }) {
  const [politicoId, setPoliticoId] = useState("");
  const [etapa, setEtapa] = useState("prospeccao");
  const [status, setStatus] = useState("");
  const [valor, setValor] = useState("");

  const available = useMemo(
    () => politicos.filter((p) => !existingDealPoliticoIds.includes(p.id)),
    [politicos, existingDealPoliticoIds]
  );

  React.useEffect(() => {
    if (open && dealStatuses?.length > 0 && !status) {
      setStatus(dealStatuses[0].nome);
    }
  }, [open, dealStatuses]);

  const handleSubmit = () => {
    if (!politicoId) return;
    onAdd({
      politico_id: politicoId,
      etapa_funil: etapa,
      deal_status: status || dealStatuses?.[0]?.nome || "nova",
      deal_valor: valor ? Number(valor) : null,
    });
    setPoliticoId("");
    setEtapa("prospeccao");
    setStatus(dealStatuses?.[0]?.nome || "");
    setValor("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar ao Funil</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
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
            <Label>Valor (R$)</Label>
            <Input type="number" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={!politicoId || politicoId === "none"}>Adicionar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}