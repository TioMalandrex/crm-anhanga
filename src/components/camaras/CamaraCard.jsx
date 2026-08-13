import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Phone, MapPin, Users } from "lucide-react";

export default function CamaraCard({ camara }) {
  return (
    <Link to={`/camaras/${camara.id}`} className="block group">
      <Card className="overflow-hidden transition-all hover:shadow-md hover:border-primary/30">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                {camara.cidade}
              </h3>
              <p className="text-sm text-muted-foreground truncate">{camara.nome}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {camara.num_vereadores != null && (
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {camara.num_vereadores} vereadores
                  </span>
                )}
                {camara.estado && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {camara.estado}{camara.regiao ? ` • ${camara.regiao}` : ""}
                  </span>
                )}
                {camara.telefone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {camara.telefone}
                  </span>
                )}
              </div>

              {camara.presidente && (
                <div className="mt-3">
                  <Badge variant="outline" className="bg-primary/5">
                    Presidente: {camara.presidente}
                    {camara.presidente_partido ? ` (${camara.presidente_partido})` : ""}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}