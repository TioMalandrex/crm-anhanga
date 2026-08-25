import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { Users, Phone, Mail, MessageCircle, MapPin, Handshake, MoreHorizontal, Calendar, MoreVertical, Pencil, Trash2, User, Building2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO } from "@/lib/constants";
import AtendimentoForm from "./AtendimentoForm";

const iconMap = { Users, Phone, Mail, MessageCircle, MapPin, Handshake, MoreHorizontal };

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function AtendimentoList({ atendimentos, politicoMap = {}, camaraMap = {}, showEntidadeName = false, onChanged }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleUpdate = async (data) => {
    setSubmitting(true);
    try {
      await base44.entities.Atendimento.update(editing.id, data);
      toast({ title: "Atendimento atualizado com sucesso!" });
      setEditing(null);
      onChanged?.();
    } catch {
      toast({ title: "Erro ao atualizar atendimento", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await base44.entities.Atendimento.delete(deleting.id);
      toast({ title: "Atendimento excluído!" });
      setDeleting(null);
      onChanged?.();
    } catch {
      toast({ title: "Erro ao excluir atendimento", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!atendimentos || atendimentos.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-12 text-center">
        <Calendar className="mx-auto h-8 w-8 text-muted-foreground/40" />
        <p className="mt-3 text-sm text-muted-foreground">Nenhum atendimento registrado.</p>
      </div>
    );
  }

  const resolveEntidade = (atend) => {
    const type = atend.atendimento_type || (atend.politico_id ? "politico" : "camara");
    if (type === "camara") {
      return {
        type,
        nome: camaraMap[atend.camara_id] || "Câmara não encontrada",
        Icon: Building2,
      };
    }
    return {
      type,
      nome: politicoMap[atend.politico_id] || "Político não encontrado",
      Icon: User,
    };
  };

  return (
    <>
      <div className="space-y-3">
        {atendimentos.map((atend) => {
          const tipo = TIPOS_ATENDIMENTO.find((t) => t.value === atend.tipo);
          const Icon = tipo ? iconMap[tipo.icon] : MoreHorizontal;
          const status = STATUS_ATENDIMENTO.find((s) => s.value === atend.status);
          const entidade = resolveEntidade(atend);
          const EntidadeIcon = entidade.Icon;

          return (
            <Card key={atend.id} className="transition-colors hover:border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{atend.assunto}</p>
                        {showEntidadeName && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <EntidadeIcon className="h-3 w-3 text-muted-foreground shrink-0" />
                            <p className="text-sm text-muted-foreground truncate">{entidade.nome}</p>
                            <Badge variant="secondary" className="shrink-0 text-[10px] px-1.5 py-0 font-normal">
                              {entidade.type === "camara" ? "Câmara" : "Político"}
                            </Badge>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {status && (
                          <Badge variant="outline" className={status.badgeClass}>{status.label}</Badge>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditing(atend)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setDeleting(atend)} className="text-destructive focus:text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle>Editar Atendimento</DialogTitle>
          </DialogHeader>
          {editing && (
            <AtendimentoForm
              politicoId={editing.atendimento_type === "camara" ? null : editing.politico_id}
              camaraId={editing.atendimento_type === "camara" ? editing.camara_id : null}
              entidadeType={editing.atendimento_type}
              initialData={editing}
              onSubmit={handleUpdate}
              isSubmitting={submitting}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir atendimento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O atendimento "{deleting?.assunto}" será permanentemente excluído.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={submitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {submitting ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}