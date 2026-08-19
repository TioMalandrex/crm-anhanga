import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { useCrmAuth } from "@/lib/CrmAuthContext";
import {
  Database, Play, Pause, RefreshCw, Building2, Users,
  CheckCircle, AlertTriangle, Loader2, MapPin, Lock
} from "lucide-react";

const ESTADOS = [
  { uf: 'SC', nome: 'Santa Catarina', count: 295 },
  { uf: 'PR', nome: 'Paraná', count: 399 },
  { uf: 'RS', nome: 'Rio Grande do Sul', count: 497 },
];

export default function PopulateData() {
  const { crmUser } = useCrmAuth();
  const { toast } = useToast();
  const [uf, setUf] = useState('SC');
  const [cidades, setCidades] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [batchSize, setBatchSize] = useState(3);
  const [running, setRunning] = useState(false);
  const [processed, setProcessed] = useState(0);
  const [results, setResults] = useState([]);
  const [currentBatch, setCurrentBatch] = useState([]);

  const runningRef = useRef(false);
  const indexRef = useRef(0);
  const cidadesRef = useRef([]);
  const batchSizeRef = useRef(3);
  const ufRef = useRef('SC');

  if (crmUser?.role !== 'admin') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <CardContent className="pt-10 pb-10 px-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <Lock className="h-7 w-7 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Acesso restrito</h2>
            <p className="text-sm text-muted-foreground">
              A atualização da base de dados é exclusiva para administradores.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleLoadCities = async (selectedUf) => {
    const targetUf = selectedUf || uf;
    if (runningRef.current) return;
    setLoadingCities(true);
    setUf(targetUf);
    try {
      const res = await base44.functions.invoke('populatePoliticos', { action: 'getCities', uf: targetUf });
      setCidades(res.data.cidades);
      cidadesRef.current = res.data.cidades;
      ufRef.current = targetUf;
      setProcessed(0);
      setResults([]);
      indexRef.current = 0;
      toast({ title: 'Municípios carregados', description: `${res.data.total} municípios de ${targetUf}` });
    } catch (e) {
      toast({ title: 'Erro ao carregar municípios', description: e.message, variant: 'destructive' });
    }
    setLoadingCities(false);
  };

  const processAll = async () => {
    runningRef.current = true;
    setRunning(true);
    batchSizeRef.current = batchSize;
    while (runningRef.current && indexRef.current < cidadesRef.current.length) {
      const batch = cidadesRef.current.slice(indexRef.current, indexRef.current + batchSizeRef.current);
      setCurrentBatch(batch);
      try {
        const res = await base44.functions.invoke('populatePoliticos', {
          action: 'processBatch',
          uf: ufRef.current,
          cidades: batch,
          colaborador_id: crmUser.id
        });
        setResults((prev) => [...res.data.results, ...prev]);
      } catch (e) {
        setResults((prev) => [{
          cidade: batch.join(', '),
          status: 'error',
          error: e.message,
          camaraAction: 'none',
          vereadoresCreated: 0,
          vereadoresUpdated: 0,
          vereadoresTotal: 0
        }, ...prev]);
      }
      indexRef.current += batch.length;
      setProcessed(indexRef.current);
    }
    runningRef.current = false;
    setRunning(false);
    setCurrentBatch([]);
    toast({ title: 'Processamento concluído', description: `${indexRef.current} municípios processados` });
  };

  const handlePause = () => {
    runningRef.current = false;
    setRunning(false);
  };

  const handleReset = () => {
    setProcessed(0);
    setResults([]);
    indexRef.current = 0;
  };

  const summary = {
    camarasCreated: results.filter((r) => r.camaraAction === 'created').length,
    camarasUpdated: results.filter((r) => r.camaraAction === 'updated').length,
    vereadoresCreated: results.reduce((s, r) => s + (r.vereadoresCreated || 0), 0),
    vereadoresUpdated: results.reduce((s, r) => s + (r.vereadoresUpdated || 0), 0),
    errors: results.filter((r) => r.status === 'error').length,
  };

  const progress = cidades.length > 0 ? (processed / cidades.length) * 100 : 0;
  const remaining = cidades.length - processed;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Atualização de Base de Dados</h1>
            <p className="text-sm text-muted-foreground">
              Pesquisa automática de câmaras e vereadores da Região Sul — dados de 2025/2026
            </p>
          </div>
        </div>
      </div>

      {/* State selector */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">Selecione o estado</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {ESTADOS.map((estado) => (
            <Card
              key={estado.uf}
              className={`cursor-pointer transition-all hover:shadow-md ${uf === estado.uf && cidades.length > 0 ? 'border-primary ring-1 ring-primary' : ''}`}
              onClick={() => !running && handleLoadCities(estado.uf)}
            >
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-lg font-bold">{estado.uf}</span>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">{estado.nome}</p>
                <p className="text-xs text-muted-foreground mt-1">{estado.count} municípios</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Controls */}
      {cidades.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {uf} — {cidades.length} municípios
            </CardTitle>
            <CardDescription>
              {processed} processados · {remaining} restantes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progress} className="h-2.5" />

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Lote:</span>
                <Select value={String(batchSize)} onValueChange={(v) => setBatchSize(Number(v))} disabled={running}>
                  <SelectTrigger className="w-20 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground">cidades por rodada</span>
              </div>

              <div className="flex-1" />

              {!running ? (
                <Button onClick={processAll} disabled={remaining === 0} className="gap-2">
                  <Play className="h-4 w-4" />
                  {processed > 0 ? 'Continuar' : 'Iniciar'} processamento
                </Button>
              ) : (
                <Button onClick={handlePause} variant="destructive" className="gap-2">
                  <Pause className="h-4 w-4" />
                  Pausar
                </Button>
              )}

              {processed > 0 && !running && (
                <Button onClick={handleReset} variant="outline" className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Reiniciar
                </Button>
              )}
            </div>

            {running && currentBatch.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processando: <strong className="text-foreground">{currentBatch.join(', ')}</strong></span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {loadingCities && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Carregando municípios do IBGE...</span>
        </div>
      )}

      {/* Summary */}
      {results.length > 0 && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-1">
                  <Building2 className="h-4 w-4 text-green-600" />
                  <span className="text-xs text-muted-foreground">Câmaras criadas</span>
                </div>
                <p className="text-2xl font-bold">{summary.camarasCreated}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className="h-4 w-4 text-blue-600" />
                  <span className="text-xs text-muted-foreground">Câmaras atualizadas</span>
                </div>
                <p className="text-2xl font-bold">{summary.camarasUpdated}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-4 w-4 text-green-600" />
                  <span className="text-xs text-muted-foreground">Vereadores criados</span>
                </div>
                <p className="text-2xl font-bold">{summary.vereadoresCreated}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className="h-4 w-4 text-blue-600" />
                  <span className="text-xs text-muted-foreground">Vereadores atualizados</span>
                </div>
                <p className="text-2xl font-bold">{summary.vereadoresUpdated}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-xs text-muted-foreground">Erros</span>
                </div>
                <p className="text-2xl font-bold">{summary.errors}</p>
              </CardContent>
            </Card>
          </div>

          {/* Results list */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Relatório de processamento</CardTitle>
              <CardDescription>{results.length} lotes processados — mais recentes primeiro</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto scrollbar-thin space-y-2">
                {results.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{r.cidade}</p>
                      {r.status === 'error' ? (
                        <p className="text-xs text-red-600 truncate">{r.error}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          {r.camaraAction === 'created' && 'Câmara criada · '}
                          {r.camaraAction === 'updated' && 'Câmara atualizada · '}
                          {r.camaraAction === 'none' && 'Câmara sem alterações · '}
                          {r.vereadoresCreated} criados · {r.vereadoresUpdated} atualizados
                          {r.vereadoresTotal > 0 && ` · ${r.vereadoresTotal} encontrados`}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={r.status === 'error' ? 'destructive' : 'secondary'}
                      className="shrink-0"
                    >
                      {r.status === 'error' ? 'Erro' : r.camaraAction === 'created' ? 'Criado' : r.camaraAction === 'updated' ? 'Atualizado' : 'Sem alteração'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {cidades.length === 0 && !loadingCities && (
        <Card className="border-dashed">
          <CardContent className="pt-10 pb-10 text-center">
            <Database className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Selecione um estado acima para carregar a lista de municípios e iniciar a atualização.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}