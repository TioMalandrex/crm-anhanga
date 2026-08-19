import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pencil, Trash2, Plus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";

const COLOR_PALETTE = [
  "#94a3b8", "#3b82f6", "#ef4444", "#16a34a", "#f97316",
  "#eab308", "#8b5cf6", "#ec4899", "#14b8a6", "#6366f1",
];

function hexToRgba(hex, alpha = 0.15) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function BadgePreview({ nome, cor }) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      style={{
        backgroundColor: hexToRgba(cor),
        color: cor,
        borderColor: hexToRgba(cor, 0.3),
      }}
    >
      {nome}
    </span>
  );
}

export default function StatusManagerDialog({ open, onOpenChange, onStatusesChanged }) {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [formNome, setFormNome] = useState("");
  const [formCor, setFormCor] = useState(COLOR_PALETTE[0]);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [migrateTo, setMigrateTo] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  const loadStatuses = async () => {
    try {
      const data = await base44.entities.DealStatus.list("ordem", 100);
      setStatuses(data);
    } catch {
      toast({ title: "Erro ao carregar status", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setLoading(true);
      loadStatuses();
    }
  }, [open]);

  const resetForm = () => {
    setFormNome("");
    setFormCor(COLOR_PALETTE[0]);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!formNome.trim()) {
      toast({ title: "Nome é obrigatório", variant: "destructive" });
      return;
    }
    try {
      if (editingId) {
        await base44.entities.DealStatus.update(editingId, { nome: formNome.trim(), cor: formCor });
        toast({ title: "Status atualizado!" });
      } else {
        const ordem = statuses.length;
        await base44.entities.DealStatus.create({ nome: formNome.trim(), cor: formCor, ordem });
        toast({ title: "Status criado!" });
      }
      await loadStatuses();
      onStatusesChanged?.();
      resetForm();
    } catch (err) {
      toast({ title: "Erro ao salvar status", description: err?.message, variant: "destructive" });
    }
  };

  const startEdit = (s) => {
    setEditingId(s.id);
    setFormNome(s.nome);
    setFormCor(s.cor);
    setShowForm(true);
  };

  const handleDeleteClick = (s) => {
    setDeleteTarget(s);
    setMigrateTo("");
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const dealsWithStatus = await base44.entities.Deal.filter({ deal_status: deleteTarget.nome }, undefined, 500);
      if (dealsWithStatus.length > 0) {
        if (!migrateTo) {
          toast({ title: "Selecione um status de destino", variant: "destructive" });
          setDeleting(false);
          return;
        }
        const destStatus = statuses.find((s) => s.id === migrateTo);
        await base44.entities.Deal.updateMany(
          { deal_status: deleteTarget.nome },
          { $set: { deal_status: destStatus.nome } }
        );
      }
      await base44.entities.DealStatus.delete(deleteTarget.id);
      toast({ title: "Status excluído!" });
      setDeleteTarget(null);
      setMigrateTo("");
      await loadStatuses();
      onStatusesChanged?.();
    } catch (err) {
      toast({ title: "Erro ao excluir status", description: err?.message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const availableMigrate = statuses.filter((s) => s.id !== deleteTarget?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Gerenciar Status dos Deals</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status list */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {statuses.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-4">
                  Nenhum status cadastrado.
                </p>
              )}
              {statuses.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-card p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.cor }} />
                    <BadgePreview nome={s.nome} cor={s.cor} />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(s)}
                      className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(s)}
                      className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Form */}
            {showForm ? (
              <div className="space-y-3 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">
                    {editingId ? "Editar Status" : "Novo Status"}
                  </h4>
                  <button onClick={resetForm} className="rounded p-1 text-muted-foreground hover:bg-muted">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nome</Label>
                  <Input
                    value={formNome}
                    onChange={(e) => setFormNome(e.target.value)}
                    placeholder="Ex: Aguardando retorno"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Cor</Label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c}
                        onClick={() => setFormCor(c)}
                        className={`h-7 w-7 rounded-full border-2 transition-all ${
                          formCor === c ? "border-foreground scale-110" : "border-transparent"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input
                      type="color"
                      value={formCor}
                      onChange={(e) => setFormCor(e.target.value)}
                      className="h-7 w-7 cursor-pointer rounded-full border border-border"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Preview:</span>
                  <BadgePreview nome={formNome || "Status"} cor={formCor} />
                </div>
                <Button onClick={handleSubmit} className="w-full" size="sm">
                  {editingId ? "Salvar Alterações" : "Criar Status"}
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => { setEditingId(null); setFormNome(""); setFormCor(COLOR_PALETTE[0]); setShowForm(true); }}
                variant="outline"
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" />
                Novo Status
              </Button>
            )}
          </div>
        )}
      </DialogContent>

      {/* Delete confirmation with migration */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) { setDeleteTarget(null); setMigrateTo(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Excluir Status</DialogTitle>
          </DialogHeader>
          <DeleteConfirmBody
            deleteTarget={deleteTarget}
            availableMigrate={availableMigrate}
            migrateTo={migrateTo}
            setMigrateTo={setMigrateTo}
            deleting={deleting}
            onCancel={() => { setDeleteTarget(null); setMigrateTo(""); }}
            onConfirm={confirmDelete}
          />
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}

function DeleteConfirmBody({ deleteTarget, availableMigrate, migrateTo, setMigrateTo, deleting, onCancel, onConfirm }) {
  const [dealCount, setDealCount] = useState(null);
  useEffect(() => {
    if (deleteTarget) {
      base44.entities.Deal.filter({ deal_status: deleteTarget.nome }, undefined, 500)
        .then((d) => setDealCount(d.length))
        .catch(() => setDealCount(0));
    }
  }, [deleteTarget]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Tem certeza que deseja excluir o status{" "}
        <span className="font-semibold text-foreground">{deleteTarget?.nome}</span>?
      </p>
      {dealCount !== null && dealCount > 0 && (
        <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-sm text-destructive">
            {dealCount} deal(s) possuem este status. Selecione para qual status movê-los:
          </p>
          <Select value={migrateTo} onValueChange={setMigrateTo}>
            <SelectTrigger><SelectValue placeholder="Selecione o status de destino" /></SelectTrigger>
            <SelectContent>
              {availableMigrate.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel} disabled={deleting}>Cancelar</Button>
        <Button variant="destructive" onClick={onConfirm} disabled={deleting || (dealCount > 0 && !migrateTo)}>
          {deleting ? "Excluindo..." : "Excluir"}
        </Button>
      </div>
    </div>
  );
}