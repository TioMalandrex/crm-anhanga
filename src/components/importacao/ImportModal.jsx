import React, { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { parseExcelFile } from "@/lib/excelUtils";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { useCrmData } from "@/lib/useCrmData";

export default function ImportModal({ open, onClose, entityType, onSuccess }) {
  const [file, setFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);
  const { toast } = useToast();
  const { colaboradorId } = useUserDataScope();
  const { createCamara, createPolitico, createDeal } = useCrmData();

  const entityName = entityType === "camara" ? "Camara" : "Politico";
  const labelSingular = entityType === "camara" ? "Câmara" : "Político";
  const labelPlural = entityType === "camara" ? "Câmaras" : "Políticos";

  const reset = () => {
    setFile(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };

  const handleImport = async () => {
    if (!file) return;
    setProcessing(true);
    setResult(null);

    try {
      const { valid, errors } = await parseExcelFile(file, entityType);
      let imported = 0;
      let dealsCreated = 0;
      const importErrors = [];

      // Busca os DealStatus cadastrados para resolver o nome do status da planilha
      const dealStatuses = await base44.entities.DealStatus.list("ordem", 100).catch(() => []);
      const statusNames = (dealStatuses || []).map((s) => s.nome.toLowerCase());
      const defaultStatus = dealStatuses?.[0]?.nome || "nova";
      const resolveDealStatus = (val) => {
        const norm = String(val).toLowerCase().trim();
        if (statusNames.includes(norm)) {
          return dealStatuses.find((s) => s.nome.toLowerCase() === norm).nome;
        }
        const partial = statusNames.find((n) => n.includes(norm) || norm.includes(n));
        return partial ? dealStatuses.find((s) => s.nome.toLowerCase() === partial).nome : defaultStatus;
      };

      for (let i = 0; i < valid.length; i++) {
        try {
          const created =
            entityType === "camara"
              ? await createCamara(valid[i])
              : await createPolitico(valid[i]);
          imported++;

          // Cria Deal no Kanban se etapa_funil preenchida (políticos e câmaras)
          if (created?.id && valid[i].etapa_funil) {
            try {
              const idField = entityType === "camara" ? "camara_id" : "politico_id";
              const existing = await base44.entities.Deal.filter({
                [idField]: created.id,
                colaborador_id: colaboradorId,
              });
              if (!existing || existing.length === 0) {
                const dealData = {
                  deal_type: entityType === "camara" ? "camara" : "politico",
                  [idField]: created.id,
                  colaborador_id: colaboradorId,
                  etapa_funil: valid[i].etapa_funil,
                };
                if (valid[i].deal_status) dealData.deal_status = resolveDealStatus(valid[i].deal_status);
                if (valid[i].deal_valor != null) dealData.deal_valor = valid[i].deal_valor;
                await createDeal(dealData);
                dealsCreated++;
              }
            } catch (dealErr) {
              // Deal falhou mas o registro foi criado — não bloqueia a importação
              console.warn("Deal não criado para", created.id, dealErr);
            }
          }
        } catch (err) {
          importErrors.push({
            linha: `Registro ${i + 1}`,
            motivo: err?.message || "Erro ao salvar no banco",
          });
        }
      }

      const allErrors = [...errors, ...importErrors];
      setResult({ imported, total: valid.length, dealsCreated, errors: allErrors });

      if (imported > 0) {
        toast({
          title: "Importação concluída",
          description:
            dealsCreated > 0
              ? `${imported} ${labelPlural.toLowerCase()} importado(s) — ${dealsCreated} adicionado(s) ao Kanban.`
              : `${imported} ${labelPlural.toLowerCase()} importado(s) com sucesso.`,
        });
        onSuccess?.();
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Erro ao processar arquivo",
        description: err?.message || "Verifique o formato do arquivo.",
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Importar {labelPlural}
          </DialogTitle>
          <DialogDescription>
            Selecione um arquivo Excel (.xlsx) com os dados de {labelPlural.toLowerCase()}. Use o modelo baixado para garantir o formato correto.
          </DialogDescription>
        </DialogHeader>

        {!result ? (
          <div className="space-y-4">
            <div className="rounded-lg border-2 border-dashed border-border p-6 text-center">
              <Upload className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-2 text-sm text-muted-foreground">
                {file ? file.name : "Arraste ou clique para selecionar um arquivo .xlsx"}
              </p>
              <Input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="mt-3 cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-h-[350px] overflow-y-auto scrollbar-thin">
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
              <span className="text-sm font-medium text-green-800">
                {result.imported} {labelPlural.toLowerCase()} importado(s) com sucesso
                {result.dealsCreated > 0 && ` — ${result.dealsCreated} no Kanban`}
              </span>
            </div>
            {result.errors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {result.errors.length} linha(s) ignorada(s):
                </div>
                <div className="space-y-1.5">
                  {result.errors.map((err, i) => (
                    <div key={i} className="flex gap-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs">
                      <span className="font-semibold text-red-700 shrink-0">Linha {err.linha}:</span>
                      <span className="text-red-600">{err.motivo}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {!result ? (
            <>
              <Button variant="outline" onClick={handleClose} disabled={processing}>
                Cancelar
              </Button>
              <Button onClick={handleImport} disabled={!file || processing}>
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Processando...
                  </>
                ) : (
                  "Importar"
                )}
              </Button>
            </>
          ) : (
            <Button onClick={handleClose}>Concluir</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}