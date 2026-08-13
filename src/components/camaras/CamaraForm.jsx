import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ESTADOS, PARTIDOS } from "@/lib/constants";

const emptyForm = {
  nome: "", cidade: "", estado: "", regiao: "", num_vereadores: "", telefone: "",
  endereco: "", email: "", site: "",
  presidente: "", presidente_partido: "",
  vice_presidente_1: "", vice_presidente_1_partido: "",
  vice_presidente_2: "", vice_presidente_2_partido: "",
  secretario_1: "", secretario_1_partido: "",
  secretario_2: "", secretario_2_partido: "",
  observacoes: "",
};

function CargoField({ label, nomeValue, partidoValue, onNome, onPartido }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">{label}</Label>
        <Input value={nomeValue || ""} onChange={(e) => onNome(e.target.value)} placeholder="Nome completo" />
      </div>
      <div className="space-y-1.5 w-full sm:w-32">
        <Label className="text-xs text-muted-foreground">Partido</Label>
        <Select value={partidoValue || "none"} onValueChange={(v) => onPartido(v === "none" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">—</SelectItem>
            {PARTIDOS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export default function CamaraForm({ initialData, onSubmit, isSubmitting = false, onCancel }) {
  const [form, setForm] = useState({ ...emptyForm, ...initialData });

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleEstadoChange = (uf) => {
    const estado = ESTADOS.find((e) => e.uf === uf);
    setForm((prev) => ({ ...prev, estado: uf, regiao: estado?.regiao || prev.regiao }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nome.trim() || !form.cidade.trim()) return;
    const payload = { ...form, num_vereadores: form.num_vereadores ? Number(form.num_vereadores) : null };
    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Dados da Câmara</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Nome da Câmara *</Label>
            <Input value={form.nome} onChange={(e) => setField("nome", e.target.value)} placeholder="Ex: Câmara Municipal de Araranguá" required />
          </div>
          <div className="space-y-1.5">
            <Label>Cidade *</Label>
            <Input value={form.cidade} onChange={(e) => setField("cidade", e.target.value)} placeholder="Ex: Araranguá" required />
          </div>
          <div className="space-y-1.5">
            <Label>Estado (UF)</Label>
            <Select value={form.estado || "none"} onValueChange={handleEstadoChange}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {ESTADOS.map((e) => <SelectItem key={e.uf} value={e.uf}>{e.uf} — {e.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Região</Label>
            <Input value={form.regiao} readOnly placeholder="Automático" className="bg-muted/50" />
          </div>
          <div className="space-y-1.5">
            <Label>Nº de Vereadores</Label>
            <Input type="number" min="0" value={form.num_vereadores || ""} onChange={(e) => setField("num_vereadores", e.target.value)} placeholder="Ex: 15" />
          </div>
          <div className="space-y-1.5">
            <Label>Telefone</Label>
            <Input value={form.telefone || ""} onChange={(e) => setField("telefone", e.target.value)} placeholder="(00) 0000-0000" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Contato</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Endereço</Label>
            <Input value={form.endereco || ""} onChange={(e) => setField("endereco", e.target.value)} placeholder="Endereço completo" />
          </div>
          <div className="space-y-1.5">
            <Label>E-mail</Label>
            <Input type="email" value={form.email || ""} onChange={(e) => setField("email", e.target.value)} placeholder="email@camara.gov.br" />
          </div>
          <div className="space-y-1.5">
            <Label>Site</Label>
            <Input value={form.site || ""} onChange={(e) => setField("site", e.target.value)} placeholder="www.camara.gov.br" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Mesa Diretora</h3>
        <div className="space-y-4">
          <CargoField label="Presidente" nomeValue={form.presidente} partidoValue={form.presidente_partido}
            onNome={(v) => setField("presidente", v)} onPartido={(v) => setField("presidente_partido", v)} />
          <CargoField label="1º Vice-Presidente" nomeValue={form.vice_presidente_1} partidoValue={form.vice_presidente_1_partido}
            onNome={(v) => setField("vice_presidente_1", v)} onPartido={(v) => setField("vice_presidente_1_partido", v)} />
          <CargoField label="2º Vice-Presidente" nomeValue={form.vice_presidente_2} partidoValue={form.vice_presidente_2_partido}
            onNome={(v) => setField("vice_presidente_2", v)} onPartido={(v) => setField("vice_presidente_2_partido", v)} />
          <CargoField label="1º Secretário(a)" nomeValue={form.secretario_1} partidoValue={form.secretario_1_partido}
            onNome={(v) => setField("secretario_1", v)} onPartido={(v) => setField("secretario_1_partido", v)} />
          <CargoField label="2º Secretário(a)" nomeValue={form.secretario_2} partidoValue={form.secretario_2_partido}
            onNome={(v) => setField("secretario_2", v)} onPartido={(v) => setField("secretario_2_partido", v)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Observações</Label>
        <Textarea value={form.observacoes || ""} onChange={(e) => setField("observacoes", e.target.value)} placeholder="Anotações gerais..." rows={3} />
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-border">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>Cancelar</Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  );
}