import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MapPin, Phone, Mail } from "lucide-react";
import { CARGOS, NIVEIS_INTERESSE, STATUS_POLITICO, getLabel } from "@/lib/constants";
import { calcularStatusPolitico } from "@/lib/politicoUtils";

export default function PoliticoCard({ politico }) {
  const cargo = getLabel(CARGOS, politico.cargo);
  const interesse = NIVEIS_INTERESSE.find((n) => n.value === politico.nivel_interesse);
  const status = STATUS_POLITICO.find((s) => s.value === calcularStatusPolitico(politico));
  const iniciais = (politico.nome || "?").split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  return (
    <Link to={`/politicos/${politico.id}`} className="block group">
      <Card className="overflow-hidden transition-all hover:shadow-md hover:border-primary/30">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <Avatar className="h-12 w-12 border border-border">
              <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                {iniciais}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                    {politico.nome}
                  </h3>
                  <p className="text-sm text-muted-foreground truncate">{cargo}</p>
                </div>
                {politico.partido && (
                  <Badge variant="outline" className="shrink-0 font-medium">
                    {politico.partido}
                  </Badge>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {politico.cidade && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {politico.cidade}{politico.estado ? `/${politico.estado}` : ""}
                  </span>
                )}
                {politico.telefone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {politico.telefone}
                  </span>
                )}
                {politico.email && (
                  <span className="flex items-center gap-1 truncate">
                    <Mail className="h-3 w-3" />
                    <span className="truncate">{politico.email}</span>
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {interesse && (
                  <Badge variant="outline" className={interesse.badgeClass}>
                    Interesse: {interesse.label}
                  </Badge>
                )}
                {status && (
                  <Badge variant="outline" className={status.badgeClass}>
                    {status.label}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}