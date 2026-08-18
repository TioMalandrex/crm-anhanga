import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { seedCamaras, seedCamarasSC, MESORREGIOES_SC, getMembrosFromCamara } from "@/lib/seedData";
import { Database, Loader2, CheckCircle2, AlertTriangle, MapPin } from "lucide-react";

// Conta câmaras por mesorregião no array seedCamarasSC
const countByMesorregiao = (arr) => {
  const counts = {};
  MESORREGIOES_SC.forEach((m) => (counts[m] = 0));
  arr.forEach((c) => {
    const m = c.mesorregiao || "Sul Catarinense";
    counts[m] = (counts[m] || 0) + 1;
  });
  return counts;
};

export default function Seed() {
  const { isAdmin } = useUserDataScope();
  const { toast } = useToast();
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, label: "" });
  const [results, setResults] = useState(null);

  const scCounts = countByMesorregiao(seedCamarasSC);

  const handleSeed = async () => {
    setRunning(true);
    setResults(null);
    let camarasCriadas = 0;
    let camarasPuladas = 0;
    let politicosCriados = 0;
    const erros = [];

    // Consolida ambos os arrays; seedCamaras (sul) sem mesorregião → "Sul Catarinense"
    const todasCamaras = [
      ...seedCamaras.map((c) => ({ ...c, mesorregiao: "Sul Catarinense" })),
      ...seedCamarasSC,
    ];

    try {
      // 1. Carregar câmaras e políticos existentes para deduplicação por cidade
      setProgress({ current: 0, total: todasCamaras.length, label: "Carregando dados existentes..." });
      const existingCamaras = await base44.entities.Camara.list("-created_date", 2000);
      const existingPoliticos = await base44.entities.Politico.list("-created_date", 5000);
      const cidadesExistentes = new Set(existingCamaras.map((c) => (c.cidade || "").toLowerCase()));
      const politicoNomes = new Set(existingPoliticos.map((p) => p.nome));

      // 2. Criar câmaras e seus membros (uma por vez, await sequencial)
      for (let i = 0; i < todasCamaras.length; i++) {
        const camara = todasCamaras[i];
        setProgress({ current: i + 1, total: todasCamaras.length, label: `Processando: ${camara.cidade}` });

        // Deduplicação por nome da cidade
        const cidadeKey = (camara.cidade || "").toLowerCase();
        if (cidadesExistentes.has(cidadeKey)) {
          camarasPuladas++;
          continue;
        }

        // Criar câmara
        try {
          await base44.entities.Camara.create({
            nome: camara.nome,
            cidade: camara.cidade,
            estado: "SC",
            regiao: "Sul",
            num_vereadores: camara.num_vereadores,
            telefone: camara.telefone || "",
            presidente: camara.presidente || "",
            presidente_partido: camara.presidente_partido || "",
            vice_presidente_1: camara.vice_presidente_1 || "",
            vice_presidente_1_partido: camara.vice_presidente_1_partido || "",
            vice_presidente_2: camara.vice_presidente_2 || "",
            vice_presidente_2_partido: camara.vice_presidente_2_partido || "",
            secretario_1: camara.secretario_1 || "",
            secretario_1_partido: camara.secretario_1_partido || "",
            secretario_2: camara.secretario_2 || "",
            secretario_2_partido: camara.secretario_2_partido || "",
          });
          camarasCriadas++;
          cidadesExistentes.add(cidadeKey);
        } catch (err) {
          erros.push(`Câmara ${camara.nome}: ${err?.message || "erro"}`);
          continue; // pula membros se a câmara falhou
        }

        // Criar membros da mesa diretora como políticos
        const membros = getMembrosFromCamara(camara);
        for (const membro of membros) {
          if (membro.nome && !politicoNomes.has(membro.nome)) {
            try {
              await base44.entities.Politico.create({
                nome: membro.nome,
                cargo: "vereador",
                partido: membro.partido || "",
                camara: camara.nome,
                cidade: camara.cidade,
                estado: "SC",
                regiao: "Sul",
                etapa_funil: "prospeccao",
                deal_status: "nova",
                status: "ativo",
              });
              politicosCriados++;
              politicoNomes.add(membro.nome);
            } catch (err) {
              erros.push(`Político ${membro.nome}: ${err?.message || "erro"}`);
            }
          }
        }
      }

      setResults({ camarasCriadas, camarasPuladas, politicosCriados, erros });
      toast({
        title: "Seed concluído",
        description: `${camarasCriadas} câmaras e ${politicosCriados} políticos criados. ${camarasPuladas} já existiam.`,
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Erro no seed",
        description: err?.message || "Tente novamente.",
      });
    } finally {
      setRunning(false);
      setProgress({ current: 0, total: 0, label: "" });
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-sm text-muted-foreground">
              A execução de seed de dados está disponível apenas para gestores e administradores.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Database className="h-6 w-6 text-primary" />
          Seed de Dados — 295 Câmaras de SC
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Popula o banco com todas as câmaras municipais de Santa Catarina e seus membros de mesa diretora como políticos.
        </p>
      </div>

      {/* Painel de execução com separação por mesorregião */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Resumo por Mesorregião</CardTitle>
          <CardDescription>
            Câmaras a cadastrar, organizadas por mesorregião IBGE. Registros já existentes não serão duplicados (deduplicação por cidade).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Sul de SC (já cadastrado) */}
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="flex items-center gap-2 font-medium text-green-700">
              <CheckCircle2 className="h-4 w-4" />
              Sul de SC (já cadastrado)
            </div>
            <p className="mt-1 text-sm text-green-700/80">
              {seedCamaras.length} câmaras já populadas no banco (biênio 2025-2026, mesas diretoras completas).
            </p>
          </div>

          {/* Demais regiões de SC (a cadastrar) */}
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <MapPin className="h-4 w-4 text-primary" />
              Demais regiões de SC (a cadastrar)
            </div>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">
              {seedCamarasSC.length} câmaras adicionais cobrindo o restante do estado.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {MESORREGIOES_SC.map((m) => (
                <div key={m} className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2 text-sm">
                  <span className="text-muted-foreground">{m}</span>
                  <span className="font-semibold text-foreground">{scCounts[m] || 0}</span>
                </div>
              ))}
            </div>
          </div>

          {running && (
            <div className="flex items-center gap-3 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span className="truncate">
                {progress.label} ({progress.current}/{progress.total})
              </span>
            </div>
          )}

          {results && (
            <div className="rounded-lg border p-4 space-y-2">
              <div className="flex items-center gap-2 font-medium text-green-600">
                <CheckCircle2 className="h-5 w-5" />
                Seed concluído
              </div>
              <div className="grid gap-2 sm:grid-cols-3 text-sm">
                <div className="rounded-md bg-muted/40 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Câmaras criadas</p>
                  <p className="text-lg font-bold text-foreground">{results.camarasCriadas}</p>
                </div>
                <div className="rounded-md bg-muted/40 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Políticos criados</p>
                  <p className="text-lg font-bold text-foreground">{results.politicosCriados}</p>
                </div>
                <div className="rounded-md bg-muted/40 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Já existiam</p>
                  <p className="text-lg font-bold text-muted-foreground">{results.camarasPuladas}</p>
                </div>
              </div>
              {results.erros.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                    {results.erros.length} erro(s):
                  </div>
                  <ul className="text-xs text-muted-foreground list-disc list-inside max-h-32 overflow-y-auto scrollbar-thin">
                    {results.erros.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <Button onClick={handleSeed} disabled={running} className="w-full">
            {running ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Executando...
              </>
            ) : (
              <>
                <Database className="h-4 w-4 mr-2" />
                Executar Seed Completo ({seedCamaras.length + seedCamarasSC.length} câmaras)
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}