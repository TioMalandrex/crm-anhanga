import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Phone, Mail, MessageCircle, MapPin, Handshake, MoreHorizontal, Calendar } from "lucide-react";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO, getLabel } from "@/lib/constants";

const iconMap = { Users, Phone, Mail, MessageCircle, MapPin, Handshake, MoreHorizontal };

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function AtendimentoList({ atendimentos, politicoMap = {}, showPoliticoName = false }) {
  if (!atendimentos || atendimentos.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-12 text-center">
        <Calendar className="mx-auto h-8 w-8 text-muted-foreground/40" />
        <p className="mt-3 text-sm text-muted-foreground">Nenhum atendimento registrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {atendimentos.map((atend) => {
        const tipo = TIPOS_ATENDIMENTO.find((t) => t.value === atend.tipo);
        const Icon = tipo ? iconMap[tipo.icon] : MoreHorizontal;
        const status = STATUS_ATENDIMENTO.find((s) => s.value === atend.status);
        const politicoNome = politicoMap[atend.politico_id] || "Político não encontrado";

        return (
          <Card key={atend.id} className="transition-colors hover:border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{atend.assunto}</p>
                      {showPoliticoName && (
                        <p className="text-sm text-muted-foreground truncate">{politicoNome}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {status && (
                        <Badge variant="outline" className={status.badgeClass}>{status.label}</Badge>
                      )}
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(atend.data)}
                    </span>
                    {tipo && <span>{tipo.label}</span>}
                    {atend.responsavel && <span>• {atend.responsavel}</span>}
                  </div>
                  {atend.descricao && (
                    <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{atend.descricao}</p>
                  )}
                  {atend.proximos_passos && (
                    <div className="mt-2 rounded-lg bg-muted/50 px-3 py-1.5">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium">Próximos passos:</span> {atend.proximos_passos}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}