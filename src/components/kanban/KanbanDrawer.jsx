import React, { useState } from "react";
import {
  Phone, Mail, MapPin, Users, MessageCircle, Calendar,
  User, Building, Plus,
} from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  CARGOS, NIVEIS_INTERESSE, TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO, getLabel,
} from "@/lib/constants";
import AtendimentoForm from "@/components/atendimentos/AtendimentoForm";

const ICON_MAP = { Users, Phone, Mail, MessageCircle, MapPin };
const getTipoIcon = (iconName) => ICON_MAP[iconName] || Users;

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";

const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "—";

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <p className="truncate text-sm text-foreground">{value}</p>
      </div>
    </div>
  );
}

export default function KanbanDrawer({ open, onOpenChange, politico, camara, atendimentos, onNewAtendimento }) {
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!politico && !camara) return null;

  const isCamara = !!camara;
  const interesse = !isCamara ? NIVEIS_INTERESSE.find((n) => n.value === politico.nivel_interesse) : null;
  const cargoLabel = !isCamara ? getLabel(CARGOS, politico.cargo) : null;
  const sortedAtendimentos = [...(atendimentos || [])].sort(
    (a, b) => new Date(b.data) - new Date(a.data)
  );

  const handleSubmit = async (data) => {
    setSubmitting(true);
    try {
      await onNewAtendimento(data);
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[480px]">
        {/* Header */}
        <div className="sticky top-0 z-10 border-b border-border bg-card px-6 py-4 pr-10">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            {isCamara && <Building className="h-5 w-5 text-primary" />}
            {isCamara ? camara.nome : politico.nome}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isCamara
              ? `${camara.cidade || "—"} • ${camara.estado || "—"}`
              : `${cargoLabel} • ${politico.partido || "Sem partido"}`}
          </p>
        </div>

        {/* Dados cadastrais */}
        <div className="space-y-4 border-b border-border/50 px-6 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {isCamara ? "Dados da Câmara" : "Dados Cadastrais"}
          </h3>
          {isCamara ? (
            <div className="grid grid-cols-2 gap-3">
              <InfoRow icon={MapPin} label="Cidade" value={camara.cidade} />
              <InfoRow icon={MapPin} label="Estado" value={camara.estado} />
              <InfoRow icon={Phone} label="Telefone" value={camara.telefone} />
              <InfoRow icon={Mail} label="E-mail" value={camara.email} />
              <InfoRow icon={Building} label="Endereço" value={camara.endereco} />
              <InfoRow icon={User} label="Presidente" value={camara.presidente} />
              <InfoRow icon={User} label="1º Vice-Presidente" value={camara.vice_presidente_1} />
              <InfoRow icon={User} label="2º Vice-Presidente" value={camara.vice_presidente_2} />
              <InfoRow icon={User} label="1º Secretário" value={camara.secretario_1} />
              <InfoRow icon={User} label="2º Secretário" value={camara.secretario_2} />
              {camara.observacoes && (
                <div className="col-span-2 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
                  {camara.observacoes}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <InfoRow icon={MapPin} label="Cidade" value={politico.cidade} />
                <InfoRow icon={MapPin} label="Estado" value={politico.estado} />
                <InfoRow icon={Phone} label="Telefone" value={politico.telefone} />
                <InfoRow icon={Mail} label="E-mail" value={politico.email} />
                <InfoRow icon={User} label="Chefe de Gabinete" value={politico.chefe_gabinete} />
                <InfoRow icon={User} label="Assessor" value={politico.assessor_contato} />
                <InfoRow icon={Phone} label="Tel. Assessor" value={politico.telefone_assessor} />
                <InfoRow icon={Building} label="Endereço" value={politico.endereco} />
                <InfoRow icon={Calendar} label="Início Mandato" value={formatDate(politico.mandato_inicio)} />
                <InfoRow icon={Calendar} label="Fim Mandato" value={formatDate(politico.mandato_fim)} />
              </div>
              {interesse && (
                <div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${interesse.badgeClass}`}
                  >
                    {interesse.label}
                  </span>
                </div>
              )}
              {politico.observacoes && (
                <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
                  {politico.observacoes}
                </div>
              )}
            </>
          )}
        </div>

        {/* Histórico de atendimentos */}
        <div className="px-6 py-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Histórico ({sortedAtendimentos.length})
            </h3>
            {!isCamara && (
              <Button size="sm" variant="outline" onClick={() => setShowForm(!showForm)}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Novo Atendimento
              </Button>
            )}
          </div>

          {isCamara ? (
            <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
              <Building className="mr-1.5 inline h-4 w-4" />
              Atendimentos são registrados por político. Para registrar um contato com esta câmara, adicione os vereadores ao funil.
            </div>
          ) : (
            <>
              {showForm && (
                <div className="mb-4 rounded-lg border border-border bg-muted/30 p-4">
                  <AtendimentoForm
                    politicoId={politico.id}
                    onSubmit={handleSubmit}
                    onCancel={() => setShowForm(false)}
                    isSubmitting={submitting}
                  />
                </div>
              )}

              {sortedAtendimentos.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum atendimento registrado.
                </p>
              ) : (
            <div className="space-y-1">
              {sortedAtendimentos.map((a, i) => {
                const tipo = TIPOS_ATENDIMENTO.find((t) => t.value === a.tipo);
                const statusInfo = STATUS_ATENDIMENTO.find((s) => s.value === a.status);
                const Icon = getTipoIcon(tipo?.icon);
                const isLast = i === sortedAtendimentos.length - 1;
                return (
                  <div key={a.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                      {!isLast && <div className="w-px flex-1 bg-border" />}
                    </div>
                    <div className={`flex-1 ${isLast ? "pb-0" : "pb-4"}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">
                          {tipo?.label || "—"}
                        </span>
                        {statusInfo && (
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusInfo.badgeClass}`}
                          >
                            {statusInfo.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{formatDateTime(a.data)}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{a.assunto}</p>
                      {a.resultado && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          <strong>Resultado:</strong> {a.resultado}
                        </p>
                      )}
                      {a.responsavel && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Responsável: {a.responsavel}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}