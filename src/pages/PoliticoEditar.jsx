import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PoliticoForm from "@/components/politicos/PoliticoForm";

export default function PoliticoEditar() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(!!id);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      base44.entities.Politico.get(id)
        .then(setInitialData)
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleSubmit = async (data) => {
    setSubmitting(true);
    try {
      if (id) {
        await base44.entities.Politico.update(id, data);
        toast({ title: "Político atualizado com sucesso!" });
      } else {
        const created = await base44.entities.Politico.create(data);
        toast({ title: "Político cadastrado com sucesso!" });
        navigate(`/politicos/${created.id}`);
        return;
      }
      navigate(`/politicos/${id}`);
    } catch (err) {
      toast({ title: "Erro ao salvar político", variant: "destructive" });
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <Button variant="ghost" size="sm" onClick={() => navigate(id ? `/politicos/${id}` : "/politicos")} className="mb-4 text-muted-foreground">
        <ArrowLeft className="h-4 w-4 mr-1" />
        Voltar
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{id ? "Editar Político" : "Novo Político"}</CardTitle>
        </CardHeader>
        <CardContent>
          <PoliticoForm
            initialData={initialData}
            onSubmit={handleSubmit}
            isSubmitting={submitting}
            onCancel={() => navigate(id ? `/politicos/${id}` : "/politicos")}
          />
        </CardContent>
      </Card>
    </div>
  );
}