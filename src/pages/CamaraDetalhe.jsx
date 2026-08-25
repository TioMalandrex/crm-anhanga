import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, Pencil, Building2, Phone, Mail, Globe, MapPin, Users, Mailbox, MessageSquare, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useUserDataScope } from "@/lib/useUserDataScope";
import AtendimentoList from "@/components/atendimentos/AtendimentoList";
import AtendimentoForm from "@/components/atendimentos/AtendimentoForm";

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

export default function CamaraDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [camara, setCamara] = useState(null);
  const [atendimentos, setAtendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { isAdmin, colaboradorId } = useUserDataScope();

  const loadData = () => {
    const atendimentosQuery = isAdmin
      ? { camara_id: id }
      : { camara_id: id, colaborador_id: colaboradorId };
    Promise.all([
      base44.entities.Camara.get(id),
      base44.entities.Atendimento.filter(atendimentosQuery, "-data", 50),
    ])
      .then(([c, a]) => {
        setCamara(c);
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

  if (!camara) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-muted-foreground">Câmara não encontrada.</p>
        <Button asChild className="mt-4"><Link to="/camaras">Voltar para lista</Link></Button>
      </div>
    );
  }

  const mesaDiretora = [
    { cargo: "Presidente", nome: camara.presidente, partido: camara.presidente_partido },
    { cargo: "1º Vice-Presidente", nome: camara.vice_presidente_1, partido: camara.vice_presidente_1_partido },
    { cargo: "2º Vice-Presidente", nome: camara.vice_presidente_2, partido: camara.vice_presidente_2_partido },
    { cargo: "1º Secretário(a)", nome: camara.secretario_1, partido: camara.secretario_1_partido },
    { cargo: "2º Secretário(a)", nome: camara.secretario_2, partido: camara.secretario_2_partido },
  ].filter((p) => p.nome);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <Button variant="ghost" size="sm" onClick={() => navigate("/camaras")} className="mb-4 text-muted-foreground">
        <ArrowLeft className="h-4 w-4 mr-1" />
        Voltar
      </Button>

      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-7 w-7" />
            </div>
            <div className="flex-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h1 className="text-xl font-bold tracking-tight">{camara.cidade}</h1>
                  <p className="text-sm text-muted-foreground">{camara.nome}</p>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/camaras/${camara.id}/editar`}>
                    <Pencil className="h-4 w-4 mr-1" />
                    Editar
                  </Link>
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {camara.num_vereadores != null && (
                  <Badge variant="outline" className="bg-primary/5">
                    <Users className="h-3 w-3 mr-1" />
                    {camara.num_vereadores} vereadores
                  </Badge>
                )}
                {camara.estado && <Badge variant="outline">{camara.estado}</Badge>}
                {camara.regiao && <Badge variant="outline">{camara.regiao}</Badge>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Mesa Diretora */}
        <Card>
          <CardHeader><CardTitle className="text-base">Mesa Diretora</CardTitle></CardHeader>
          <CardContent>
            {mesaDiretora.length > 0 ? (
              <div className="space-y-3">
                {mesaDiretora.map((m, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{m.cargo}</p>
                      <p className="text-sm font-medium text-foreground truncate">{m.nome}</p>
                    </div>
                    {m.partido && (
                      <Badge variant="outline" className="shrink-0">{m.partido}</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4">Nenhum membro da mesa diretora cadastrado.</p>
            )}
          </CardContent>
        </Card>

        {/* Contato */}
        <Card>
          <CardHeader><CardTitle className="text-base">Contato e Endereço</CardTitle></CardHeader>
          <CardContent className="divide-y divide-border">
            <InfoRow icon={Phone} label="Telefone" value={camara.telefone} />
            <InfoRow icon={MapPin} label="Endereço" value={camara.endereco} />
            <InfoRow icon={Mail} label="E-mail" value={camara.email} />
            <InfoRow icon={Globe} label="Site" value={camara.site} />
          </CardContent>
        </Card>
      </div>

      {camara.observacoes && (
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-base">Observações</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{camara.observacoes}</p>
          </CardContent>
        </Card>
      )}

      {/* Atendimentos */}
      <div className="mt-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              Atendimentos ({atendimentos.length})
            </CardTitle>
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Novo Atendimento
            </Button>
          </CardHeader>
          <CardContent>
            <AtendimentoList atendimentos={atendimentos} camaraMap={{ [camara.id]: camara.nome }} showEntidadeName onChanged={loadData} />
          </CardContent>
        </Card>
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle>Novo Atendimento — {camara.nome}</DialogTitle>
          </DialogHeader>
          <AtendimentoForm
            camaraId={camara.id}
            entidadeType="camara"
            onSubmit={handleCreateAtendimento}
            isSubmitting={submitting}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}