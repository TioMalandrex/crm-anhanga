import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, Pencil, Plus, MapPin, Phone, Mail, Building, Calendar, User, MessageSquare } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { CARGOS, NIVEIS_INTERESSE, STATUS_POLITICO, getLabel } from "@/lib/constants";
import { calcularStatusPolitico } from "@/lib/politicoUtils";
import AtendimentoList from "@/components/atendimentos/AtendimentoList";
import AtendimentoForm from "@/components/atendimentos/AtendimentoForm";
import { useUserDataScope } from "@/lib/useUserDataScope";

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground break-words">{value}</p>
      </div>
    </div>
  );
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR");
}

export default function PoliticoDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [politico, setPolitico] = useState(null);
  const [atendimentos, setAtendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { isAdmin, colaboradorId } = useUserDataScope();

  const loadData = () => {
    const atendimentosQuery = isAdmin
      ? { politico_id: id }
      : { politico_id: id, colaborador_id: colaboradorId };
    Promise.all([
      base44.entities.Politico.get(id),
      base44.entities.Atendimento.filter(atendimentosQuery, "-data", 50),
    ])
      .then(([p, a]) => {
        setPolitico(p);
        setAtendimentos(a);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleCreateAtendimento = async (data) => {
    setSubmitting(true);
    try {
      await base44.entities.Atendimento.create(data);
      toast({ title: "Atendimento registrado com sucesso!" });
      setDialogOpen(false);
      loadData();
    } catch (err) {
      toast({ title: "Erro ao registrar atendimento", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!politico) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-muted-foreground">Político não encontrado.</p>
        <Button asChild className="mt-4"><Link to="/politicos">Voltar para lista</Link></Button>
      </div>
    );
  }

  const cargo = getLabel(CARGOS, politico.cargo);
  const interesse = NIVEIS_INTERESSE.find((n) => n.value === politico.nivel_interesse);
  const status = STATUS_POLITICO.find((s) => s.value === calcularStatusPolitico(politico));
  const iniciais = (politico.nome || "?").split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const canEdit = true; // base compartilhada — todos os usuários podem editar

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <Button variant="ghost" size="sm" onClick={() => navigate("/politicos")} className="mb-4 text-muted-foreground">
        <ArrowLeft className="h-4 w-4 mr-1" />
        Voltar
      </Button>

      {/* Header */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <Avatar className="h-16 w-16 border border-border">
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-lg">{iniciais}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h1 className="text-xl font-bold tracking-tight">{politico.nome}</h1>
                  <p className="text-sm text-muted-foreground">{cargo}{politico.partido ? ` • ${politico.partido}` : ""}</p>
                </div>
                {canEdit && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/politicos/${politico.id}/editar`}>
                      <Pencil className="h-4 w-4 mr-1" />
                      Editar
                    </Link>
                  </Button>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {interesse && <Badge variant="outline" className={interesse.badgeClass}>Interesse: {interesse.label}</Badge>}
                {status && <Badge variant="outline" className={status.badgeClass}>{status.label}</Badge>}
                {politico.regiao && <Badge variant="outline">{politico.regiao}</Badge>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Informações de Contato</CardTitle></CardHeader>
            <CardContent className="divide-y divide-border">
              <InfoRow icon={Building} label="Câmara / Casa Legislativa" value={politico.camara} />
              <InfoRow icon={MapPin} label="Localização" value={[politico.cidade, politico.estado].filter(Boolean).join(" — ")} />
              <InfoRow icon={Phone} label="Telefone" value={politico.telefone} />
              <InfoRow icon={Mail} label="E-mail" value={politico.email} />
              <InfoRow icon={User} label="Chefe de Gabinete" value={politico.chefe_gabinete} />
              <InfoRow icon={User} label="Assessor de Contato" value={politico.assessor_contato} />
              <InfoRow icon={Phone} label="Telefone do Assessor" value={politico.telefone_assessor} />
              <InfoRow icon={Building} label="Endereço do Gabinete" value={politico.endereco} />
            </CardContent>
          </Card>

          {politico.observacoes && (
            <Card>
              <CardHeader><CardTitle className="text-base">Observações</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{politico.observacoes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar info */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Mandato</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Início</p>
                  <p className="text-sm font-medium">{formatDate(politico.mandato_inicio)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Fim</p>
                  <p className="text-sm font-medium">{formatDate(politico.mandato_fim)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Atendimentos */}
      <div className="mt-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              Atendimentos ({atendimentos.length})
            </CardTitle>
            {canEdit && (
              <Button size="sm" onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Novo Atendimento
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <AtendimentoList atendimentos={atendimentos} politicoMap={{ [politico.id]: politico.nome }} showEntidadeName onChanged={loadData} />
          </CardContent>
        </Card>
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle>Novo Atendimento — {politico.nome}</DialogTitle>
          </DialogHeader>
          <AtendimentoForm
            politicoId={politico.id}
            onSubmit={handleCreateAtendimento}
            isSubmitting={submitting}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}