import React, { useState, useEffect, useRef } from "react";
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
  CheckCircle, AlertTriangle, Loader2, MapPin, Lock, Cloud, CloudOff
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
  const [activeJob, setActiveJob] = useState(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [starting, setStarting] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    loadActiveJob();
    return () => stopPolling();
  }, []);

  const loadActiveJob = async () => {
    try {
      const jobs = await base44.entities.PopulateJob.list('-created_date', 10);
      const active = jobs.find(j => j.status === 'running' || j.status === 'processing' || j.status === 'paused');
      if (active) {
        setActiveJob(active);
        setUf(active.uf);
        setBatchSize(active.batchSize || 3);
        if (active.status === 'running' || active.status === 'processing') {
          startPolling(active.id);
        }
      }
    } catch (e) { /* ignore */ }
    setLoadingJob(false);
  };

  const startPolling = (jobId) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const job = await base44.entities.PopulateJob.get(jobId);
        setActiveJob(job);
        if (job.status === 'done' || job.status === 'error' || job.status === 'paused') {
          stopPolling();
        }
      } catch (e) { /* ignore */ }
    }, 5000);
  };

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const handleLoadCities = async (selectedUf) => {
    setLoadingCities(true);
    setUf(selectedUf);
    try {
      const res = await base44.functions.invoke('populatePoliticos', { action: 'getCities', uf: selectedUf, requester_id: crmUser.id });
      setCidades(res.data.cidades);
      toast({ title: 'Municípios carregados', description: `${res.data.total} municípios de ${selectedUf}` });
    } catch (e) {
      toast({ title: 'Erro ao carregar municípios', description: e.message, variant: 'destructive' });
    }
    setLoadingCities(false);
  };

  const handleStart = async () => {
    setStarting(true);
    try {
      const job = await base44.entities.PopulateJob.create({
        uf, cidades, indice: 0, status: 'running', batchSize,
        colaborador_id: crmUser.id,
        camaras_created: 0, camaras_updated: 0,
        vereadores_created: 0, vereadores_updated: 0,
        errors: 0, resultados: []
      });
      setActiveJob(job);
      startPolling(job.id);
      base44.functions.invoke('populatePoliticos', { action: 'processJobBatch' }).catch(() => {});
      toast({ title: 'Processamento iniciado', description: 'Rodando em segundo plano no servidor' });
    } catch (e) {
      toast({ title: 'Erro ao iniciar', description: e.message, variant: 'destructive' });
    }
    setStarting(false);
  };

  const handlePause = async () => {
    try {
      await base44.entities.PopulateJob.update(activeJob.id, { status: 'paused' });
      setActiveJob(prev => ({ ...prev, status: 'paused' }));
      stopPolling();
      toast({ title: 'Processamento pausado' });
    } catch (e) {
      toast({ title: 'Erro ao pausar', description: e.message, variant: 'destructive' });
    }
  };

  const handleResume = async () => {
    try {
      await base44.entities.PopulateJob.update(activeJob.id, { status: 'running' });
      setActiveJob(prev => ({ ...prev, status: 'running' }));
      startPolling(activeJob.id);
      base44.functions.invoke('populatePoliticos', { action: 'processJobBatch' }).catch(() => {});
      toast({ title: 'Processamento retomado' });
    } catch (e) {
      toast({ title: 'Erro ao retomar', description: e.message, variant: 'destructive' });
    }
  };

  const handleNewJob = () => {
    stopPolling();
    setActiveJob(null);
    setCidades([]);
  };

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

  if (loadingJob) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // ===== Active job progress view =====
  if (activeJob) {
    const total = (activeJob.cidades || []).length;
    const processed = activeJob.indice || 0;
    const progress = total > 0 ? (processed / total) * 100 : 0;
    const remaining = total - processed;
    const resultados = (activeJob.resultados || []).slice().reverse();
    const isRunning = activeJob.status === 'running' || activeJob.status === 'processing';
    const isPaused = activeJob.status === 'paused';
    const isDone = activeJob.status === 'done';

    return (
      <div className="p-6 lg:p-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Atualização de Base de Dados</h1>
              <p className="text-sm text-muted-foreground">
                Pesquisa automática de câmaras e vereadores — dados de 2025/2026
              </p>
            </div>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {activeJob.uf} — {total} municípios
                </CardTitle>
                <CardDescription>
                  {processed} processados · {remaining} restantes
                </CardDescription>
              </div>
              {isRunning && (
                <Badge className="bg-blue-500/10 text-blue-700 border-blue-200 gap-1.5">
                  <Cloud className="h-3.5 w-3.5" />
                  Rodando em segundo plano
                </Badge>
              )}
              {isPaused && (
                <Badge variant="secondary" className="gap-1.5">
                  <CloudOff className="h-3.5 w-3.5" />
                  Pausado
                </Badge>
              )}
              {isDone && (
                <Badge className="bg-green-500/10 text-green-700 border-green-200 gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5" />
                  Concluído
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progress} className="h-2.5" />

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Lote:</span>
                <span className="text-sm font-medium">{activeJob.batchSize || 3}</span>
                <span className="text-xs text-muted-foreground">cidades por rodada</span>
              </div>
              <div className="flex-1" />

              {isRunning && (
                <Button onClick={handlePause} variant="destructive" className="gap-2">
                  <Pause className="h-4 w-4" />
                  Pausar
                </Button>
              )}
              {isPaused && (
                <Button onClick={handleResume} className="gap-2">
                  <Play className="h-4 w-4" />
                  Continuar
                </Button>
              )}
              {isDone && (
                <Button onClick={handleNewJob} variant="outline" className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Novo processamento
                </Button>
              )}
            </div>

            {isRunning && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processando em segundo plano — o servidor atualiza o progresso a cada ~5 minutos. Você pode fechar esta página.</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-2 mb-1">
                <Building2 className="h-4 w-4 text-green-600" />
                <span className="text-xs text-muted-foreground">Câmaras criadas</span>
              </div>
              <p className="text-2xl font-bold">{activeJob.camaras_created || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <span className="text-xs text-muted-foreground">Câmaras atualizadas</span>
              </div>
              <p className="text-2xl font-bold">{activeJob.camaras_updated || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-2 mb-1">
                <Users className="h-4 w-4 text-green-600" />
                <span className="text-xs text-muted-foreground">Vereadores criados</span>
              </div>
              <p className="text-2xl font-bold">{activeJob.vereadores_created || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <span className="text-xs text-muted-foreground">Vereadores atualizados</span>
              </div>
              <p className="text-2xl font-bold">{activeJob.vereadores_updated || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span className="text-xs text-muted-foreground">Erros</span>
              </div>
              <p className="text-2xl font-bold">{activeJob.errors || 0}</p>
            </CardContent>
          </Card>
        </div>

        {/* Results list */}
        {resultados.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Relatório de processamento</CardTitle>
              <CardDescription>{resultados.length} municípios processados — mais recentes primeiro</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto scrollbar-thin space-y-2">
                {resultados.map((r, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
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
        )}
      </div>
    );
  }

  // ===== State selector view (no active job) =====
  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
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

      <div className="mb-6">
        <h2 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">Selecione o estado</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {ESTADOS.map((estado) => (
            <Card
              key={estado.uf}
              className={`cursor-pointer transition-all hover:shadow-md ${uf === estado.uf && cidades.length > 0 ? 'border-primary ring-1 ring-primary' : ''}`}
              onClick={() => handleLoadCities(estado.uf)}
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

      {loadingCities && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Carregando municípios do IBGE...</span>
        </div>
      )}

      {cidades.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {uf} — {cidades.length} municípios
            </CardTitle>
            <CardDescription>
              O processamento roda em segundo plano no servidor — você pode fechar a página que ele continua.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Lote:</span>
                <Select value={String(batchSize)} onValueChange={(v) => setBatchSize(Number(v))}>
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
              <Button onClick={handleStart} disabled={starting} className="gap-2">
                {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Iniciar processamento
              </Button>
            </div>
          </CardContent>
        </Card>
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