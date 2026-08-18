import React, { useState } from "react";
import { Draggable } from "@hello-pangea/dnd";
import { Phone, Mail, MoreVertical, Calendar, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEAL_STATUS, NIVEIS_INTERESSE, getLabel, CARGOS } from "@/lib/constants";

const formatCurrency = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—";

export default function KanbanCard({ deal, politico, index, lastAtendimentoDate, onCardClick, onDealUpdate, onDealDelete }) {
  const [dealStatus, setDealStatus] = useState(deal.deal_status || "nova");
  const [dealValor, setDealValor] = useState(deal.deal_valor || "");
  const [popoverOpen, setPopoverOpen] = useState(false);

  const dealBadge = DEAL_STATUS.find((d) => d.value === (deal.deal_status || "nova")) || DEAL_STATUS[0];
  const interesseBadge = NIVEIS_INTERESSE.find((n) => n.value === politico?.nivel_interesse) || NIVEIS_INTERESSE[3];
  const cargoLabel = getLabel(CARGOS, politico?.cargo);

  const handleSave = () => {
    onDealUpdate(deal.id, {
      deal_status: dealStatus,
      deal_valor: dealValor ? Number(dealValor) : null,
    });
    setPopoverOpen(false);
  };

  const handleDelete = () => {
    onDealDelete(deal.id);
    setPopoverOpen(false);
  };

  if (!politico) return null;

  return (
    <Draggable draggableId={deal.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onCardClick(deal)}
          className={`group relative cursor-pointer rounded-lg border border-border bg-card p-3 shadow-sm transition-all hover:shadow-md ${
            snapshot.isDragging ? "rotate-1 shadow-lg ring-2 ring-primary/30" : ""
          }`}
        >
          {/* Top row: deal status + menu */}
          <div className="mb-2 flex items-center justify-between">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${dealBadge.badgeClass}`}
            >
              {dealBadge.label}
            </span>
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  onClick={(e) => e.stopPropagation()}
                  className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-64"
                onClick={(e) => e.stopPropagation()}
                align="end"
              >
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Editar Deal</h4>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Status</label>
                    <Select value={dealStatus} onValueChange={setDealStatus}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DEAL_STATUS.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Valor (R$)</label>
                    <Input
                      type="number"
                      value={dealValor}
                      onChange={(e) => setDealValor(e.target.value)}
                      placeholder="0,00"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1 h-8 text-xs" onClick={handleSave}>
                      Salvar
                    </Button>
                    <Button size="sm" variant="destructive" className="h-8 w-8 p-0" onClick={handleDelete}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Name */}
          <h4 className="mb-0.5 text-sm font-semibold leading-tight text-foreground">
            {politico.nome}
          </h4>

          {/* Secondary info */}
          <p className="mb-2 text-[11px] text-muted-foreground">
            {cargoLabel} • {politico.partido || "Sem partido"} • {politico.cidade || "—"}
          </p>

          {/* Interest badge */}
          <div className="mb-2">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${interesseBadge.badgeClass}`}
            >
              {interesseBadge.label}
            </span>
          </div>

          {/* Deal value */}
          {deal.deal_valor ? (
            <p className="mb-2 text-sm font-bold text-primary">
              {formatCurrency(deal.deal_valor)}
            </p>
          ) : null}

          {/* Footer: last date + contact icons */}
          <div className="flex items-center justify-between border-t border-border/50 pt-2">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {formatDate(lastAtendimentoDate)}
            </span>
            <div className="flex items-center gap-1.5">
              {politico.telefone && <Phone className="h-3 w-3 text-muted-foreground" />}
              {politico.email && <Mail className="h-3 w-3 text-muted-foreground" />}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}