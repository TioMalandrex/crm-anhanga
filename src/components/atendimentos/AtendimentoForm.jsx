import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from "@/api/base44Client";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO } from "@/lib/constants";
import { useUserDataScope } from "@/lib/useUserDataScope";

const toDatetimeLocal = (iso) => {
  if (!iso) return new Date().toISOString().slice(0, 16);
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const toISO = (localStr) => {
  if (!localStr) return new Date().toISOString();
  return new Date(localStr).toISOString();
};

export default function AtendimentoForm({ politicoId, initialData, onSubmit, isSubmitting = false, onCancel }) {
  const { isAdmin, colaboradorId, crmUser } = useUserDataScope();
  const [form, setForm] = useState({
    tipo: "reuniao",
    status: "realizado",
    ...initialData,
    politico_id: initialData?.politico_id || politicoId || "",
    data: toDatetimeLocal(initialData?.data),
    responsavel: initialData?.responsavel || crmUser?.nome_completo || "",
    colaborador_id: initialData?.colaborador_id || crmUser?.id || "",
  });
  const [politicos, setPoliticos] = useState([]);
  const [loadingPoliticos, setLoadingPoliticos] = useState(!politicoId);
  const [colaboradores, setColaboradores] = useState([]);

  useEffect(() => {
    if (!politicoId) {
      const promise = isAdmin
        ? base44.entities.Politico.list("nome", 500)
        : base44.entities.Politico.filter({ colaborador_id: colaboradorId }, "nome", 500);
      promise
        .then(setPoliticos)
        .catch(() => {})
        .finally(() => setLoadingPoliticos(false));
    }
  }, [politicoId, isAdmin, colaboradorId]);

  useEffect(() => {
    if (isAdmin) {
      base44.functions.invoke("crmAuth", { action: "listUsers" })
        .then((res) => {
          const approved = (res?.data?.users || []).filter((u) => u.status === "aprovado");
          setColaboradores(approved);
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.politico_id || !form.assunto.trim()) return;
    onSubmit({ ...form, data: toISO(form.data), colaborador_id: form.colaborador_id || crmUser?.id });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {!politicoId && (
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Político *</Label>
            <Select value={form.politico_id} onValueChange={(v) => setField("politico_id", v)} disabled={loadingPoliticos}>
              <SelectTrigger><SelectValue placeholder={loadingPoliticos ? "Carregando..." : "Selecione o político"} /></SelectTrigger>
              <SelectContent>
                {politicos.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.nome} — {p.partido || "Sem partido"}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-1.5">
          <Label>Tipo de Atendimento *</Label>
          <Select value={form.tipo} onValueChange={(v) => setField("tipo", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIPOS_ATENDIMENTO.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Data e Hora *</Label>
          <Input type="datetime-local" value={form.data} onChange={(e) => setField("data", e.target.value)} required />
        </div>

        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => setField("status", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_ATENDIMENTO.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Responsável</Label>
          {isAdmin ? (
            <Select
              value={form.colaborador_id}
              onValueChange={(v) => {
                const col = colaboradores.find((c) => c.id === v);
                setField("colaborador_id", v);
                setField("responsavel", col?.nome_completo || "");
              }}
            >
              <SelectTrigger><SelectValue placeholder="Selecione o responsável" /></SelectTrigger>
              <SelectContent>
                {colaboradores.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input value={form.responsavel} disabled />
          )}
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label>Assunto *</Label>
          <Input value={form.assunto} onChange={(e) => setField("assunto", e.target.value)} placeholder="Resumo do assunto tratado" required />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Descrição</Label>
        <Textarea value={form.descricao} onChange={(e) => setField("descricao", e.target.value)} placeholder="Detalhes do atendimento..." rows={3} />
      </div>

      <div className="space-y-1.5">
        <Label>Resultado</Label>
        <Textarea value={form.resultado} onChange={(e) => setField("resultado", e.target.value)} placeholder="O que resultou do atendimento..." rows={2} />
      </div>

      <div className="space-y-1.5">
        <Label>Próximos Passos</Label>
        <Textarea value={form.proximos_passos} onChange={(e) => setField("proximos_passos", e.target.value)} placeholder="Ações futuras, follow-up..." rows={2} />
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-border">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar Atendimento"}
        </Button>
      </div>
    </form>
  );
}