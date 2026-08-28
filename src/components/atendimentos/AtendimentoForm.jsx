import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from "@/api/base44Client";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO, CARGOS, getLabel } from "@/lib/constants";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { useCrmAuth } from "@/lib/CrmAuthContext";
import SearchableSelect from "@/components/ui/searchable-select";
import { isoToBRTLocal, brtLocalToISO } from "@/lib/brtDate";
import { User, Building2 } from "lucide-react";

const toDatetimeLocal = (iso) => isoToBRTLocal(iso);
const toISO = (localStr) => brtLocalToISO(localStr);

export default function AtendimentoForm({
  politicoId,
  camaraId,
  entidadeType: entidadeTypeProp,
  initialData,
  onSubmit,
  isSubmitting = false,
  onCancel,
}) {
  const { isAdmin, colaboradorId, crmUser } = useUserDataScope();
  const { crmInvoke } = useCrmAuth();

  // Determina o tipo de entidade inicial
  const fixedEntidadeType = entidadeTypeProp || (camaraId ? "camara" : politicoId ? "politico" : null);
  const fixedEntidadeId = camaraId || politicoId || initialData?.politico_id || initialData?.camara_id || null;

  const [entidadeType, setEntidadeType] = useState(
    initialData?.atendimento_type || fixedEntidadeType || "politico"
  );

  const [form, setForm] = useState({
    tipo: "reuniao",
    status: "realizado",
    ...initialData,
    politico_id: initialData?.politico_id || politicoId || "",
    camara_id: initialData?.camara_id || camaraId || "",
    atendimento_type: initialData?.atendimento_type || entidadeType,
    data: toDatetimeLocal(initialData?.data),
    responsavel: initialData?.responsavel || crmUser?.nome_completo || "",
    colaborador_id: initialData?.colaborador_id || crmUser?.id || "",
  });

  const [politicos, setPoliticos] = useState([]);
  const [camaras, setCamaras] = useState([]);
  const [loadingEntidades, setLoadingEntidades] = useState(!fixedEntidadeId);
  const [colaboradores, setColaboradores] = useState([]);

  // Carrega a lista conforme o tipo (somente quando não há entidade fixa)
  useEffect(() => {
    if (fixedEntidadeId) return;
    setLoadingEntidades(true);
    if (entidadeType === "politico") {
      base44.entities.Politico.list("nome", 500)
        .then(setPoliticos)
        .catch(() => {})
        .finally(() => setLoadingEntidades(false));
    } else {
      base44.entities.Camara.list("nome", 500)
        .then(setCamaras)
        .catch(() => {})
        .finally(() => setLoadingEntidades(false));
    }
  }, [entidadeType, fixedEntidadeId]);

  useEffect(() => {
    if (isAdmin) {
      crmInvoke("crmAuth", { action: "listUsers" })
        .then((res) => {
          const approved = (res?.data?.users || []).filter((u) => u.status === "aprovado" && u.nome_usuario !== "Admin");
          setColaboradores(approved);
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleToggleType = (type) => {
    setEntidadeType(type);
    setForm((prev) => ({
      ...prev,
      atendimento_type: type,
      politico_id: type === "politico" ? prev.politico_id : "",
      camara_id: type === "camara" ? prev.camara_id : "",
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const entidadeId = entidadeType === "politico" ? form.politico_id : form.camara_id;
    if (!entidadeId || !form.assunto.trim()) return;
    const payload = {
      ...form,
      atendimento_type: entidadeType,
      politico_id: entidadeType === "politico" ? form.politico_id : "",
      camara_id: entidadeType === "camara" ? form.camara_id : "",
      data: toISO(form.data),
      colaborador_id: form.colaborador_id || crmUser?.id,
    };
    onSubmit(payload);
  };

  const showToggle = !fixedEntidadeType;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {showToggle && (
        <div className="flex rounded-lg border border-border p-1 bg-muted/40">
          <button
            type="button"
            onClick={() => handleToggleType("politico")}
            className={`flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              entidadeType === "politico" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="h-4 w-4" />
            Político
          </button>
          <button
            type="button"
            onClick={() => handleToggleType("camara")}
            className={`flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              entidadeType === "camara" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Câmara
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {!fixedEntidadeId && (
          <div className="space-y-1.5 sm:col-span-2">
            <Label>{entidadeType === "politico" ? "Político" : "Câmara"} *</Label>
            {entidadeType === "politico" ? (
              <SearchableSelect
                value={form.politico_id}
                onValueChange={(v) => setField("politico_id", v)}
                placeholder={loadingEntidades ? "Carregando..." : "Selecione o político"}
                disabled={loadingEntidades}
                options={politicos.map((p) => ({
                  value: p.id,
                  label: p.nome,
                  secondary: [getLabel(CARGOS, p.cargo), p.partido, p.cidade].filter(Boolean).join(" • "),
                }))}
              />
            ) : (
              <SearchableSelect
                value={form.camara_id}
                onValueChange={(v) => setField("camara_id", v)}
                placeholder={loadingEntidades ? "Carregando..." : "Selecione a câmara"}
                disabled={loadingEntidades}
                options={camaras.map((c) => ({
                  value: c.id,
                  label: c.nome,
                  secondary: [c.cidade, c.estado].filter(Boolean).join(" • "),
                }))}
              />
            )}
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