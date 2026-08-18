import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CARGOS, PARTIDOS, ESTADOS, NIVEIS_INTERESSE, STATUS_POLITICO, getCamaraByCargo } from "@/lib/constants";
import { calcularStatusPolitico } from "@/lib/politicoUtils";
import { useCrmAuth } from "@/lib/CrmAuthContext";

const emptyForm = {
  nome: "", cargo: "vereador", partido: "", camara: "", cidade: "", estado: "",
  regiao: "", telefone: "", email: "", nivel_interesse: "nao_respondeu",
  status: "ativo", modo_status: "automatico", foto_url: "", chefe_gabinete: "", assessor_contato: "",
  telefone_assessor: "", endereco: "", mandato_inicio: "", mandato_fim: "", observacoes: "",
};

export default function PoliticoForm({ initialData, onSubmit, isSubmitting = false, onCancel }) {
  const { crmUser } = useCrmAuth();
  const [form, setForm] = useState({ ...emptyForm, ...initialData });

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleCargoChange = (cargo) => {
    setForm((prev) => ({ ...prev, cargo, camara: getCamaraByCargo(cargo) }));
  };

  const handleEstadoChange = (uf) => {
    const estado = ESTADOS.find((e) => e.uf === uf);
    setForm((prev) => ({ ...prev, estado: uf, regiao: estado?.regiao || prev.regiao }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
    onSubmit({ ...form, colaborador_id: form.colaborador_id || crmUser?.id });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dados Principais */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Dados Principais</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Nome Completo *</Label>
            <Input value={form.nome} onChange={(e) => setField("nome", e.target.value)} placeholder="Ex: João da Silva" required />
          </div>
          <div className="space-y-1.5">
            <Label>Cargo *</Label>
            <Select value={form.cargo} onValueChange={handleCargoChange}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CARGOS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Partido</Label>
            <Select value={form.partido} onValueChange={(v) => setField("partido", v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {PARTIDOS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Câmara / Casa Legislativa</Label>
            <Input value={form.camara} onChange={(e) => setField("camara", e.target.value)} placeholder="Ex: Câmara Municipal de São Paulo" />
          </div>
        </div>
      </div>

      {/* Localização */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Localização</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Estado (UF)</Label>
            <Select value={form.estado} onValueChange={handleEstadoChange}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {ESTADOS.map((e) => <SelectItem key={e.uf} value={e.uf}>{e.uf} — {e.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Região</Label>
            <Input value={form.regiao} readOnly placeholder="Preenchida automaticamente" className="bg-muted/50" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Cidade</Label>
            <Input value={form.cidade} onChange={(e) => setField("cidade", e.target.value)} placeholder="Ex: São Paulo" />
          </div>
        </div>
      </div>

      {/* Contato */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Contato</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Telefone</Label>
            <Input value={form.telefone} onChange={(e) => setField("telefone", e.target.value)} placeholder="(00) 0000-0000" />
          </div>
          <div className="space-y-1.5">
            <Label>E-mail</Label>
            <Input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} placeholder="email@exemplo.com" />
          </div>
          <div className="space-y-1.5">
            <Label>Chefe de Gabinete</Label>
            <Input value={form.chefe_gabinete} onChange={(e) => setField("chefe_gabinete", e.target.value)} placeholder="Nome do chefe de gabinete" />
          </div>
          <div className="space-y-1.5">
            <Label>Assessor de Contato</Label>
            <Input value={form.assessor_contato} onChange={(e) => setField("assessor_contato", e.target.value)} placeholder="Nome do assessor" />
          </div>
          <div className="space-y-1.5">
            <Label>Telefone do Assessor</Label>
            <Input value={form.telefone_assessor} onChange={(e) => setField("telefone_assessor", e.target.value)} placeholder="(00) 0000-0000" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Endereço do Gabinete</Label>
            <Input value={form.endereco} onChange={(e) => setField("endereco", e.target.value)} placeholder="Endereço completo" />
          </div>
        </div>
      </div>

      {/* Mandato e Status */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Mandato e Status</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Início do Mandato</Label>
            <Input type="date" value={form.mandato_inicio || ""} onChange={(e) => setField("mandato_inicio", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Fim do Mandato</Label>
            <Input type="date" value={form.mandato_fim || ""} onChange={(e) => setField("mandato_fim", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Nível de Interesse</Label>
            <Select value={form.nivel_interesse} onValueChange={(v) => setField("nivel_interesse", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {NIVEIS_INTERESSE.map((n) => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label>Status</Label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <span className={`text-xs ${form.modo_status === "automatico" ? "font-semibold text-foreground" : "text-muted-foreground"}`}>Automático</span>
                <Switch
                  checked={form.modo_status === "manual"}
                  onCheckedChange={(checked) => setField("modo_status", checked ? "manual" : "automatico")}
                />
                <span className={`text-xs ${form.modo_status === "manual" ? "font-semibold text-foreground" : "text-muted-foreground"}`}>Manual</span>
              </label>
            </div>
            {form.modo_status === "manual" ? (
              <Select value={form.status} onValueChange={(v) => setField("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_POLITICO.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <div className="flex h-9 items-center rounded-md border border-input bg-muted/50 px-3 text-sm text-muted-foreground">
                {calcularStatusPolitico(form) === "ativo" ? "Ativo" : "Inativo"} — calculado pelas datas do mandato
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Observações */}
      <div className="space-y-1.5">
        <Label>Observações</Label>
        <Textarea value={form.observacoes} onChange={(e) => setField("observacoes", e.target.value)} placeholder="Anotações gerais sobre o político..." rows={4} />
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-border">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  );
}