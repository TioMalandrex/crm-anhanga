import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { FileSpreadsheet, Download, Upload, Users, Building2, FileDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { generateTemplate, exportToExcel } from "@/lib/excelUtils";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { useCrmData } from "@/lib/useCrmData";
import ImportModal from "@/components/importacao/ImportModal";
import { fetchAll } from "@/lib/entityPagination";

export default function ImportacaoExportacao() {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalEntity, setModalEntity] = useState("politico");
  const [exporting, setExporting] = useState(null);
  const { isAdmin } = useUserDataScope();
  const { logExport } = useCrmData();
  const { toast } = useToast();

  const openImport = (entityType) => {
    setModalEntity(entityType);
    setModalOpen(true);
  };

  const handleExport = async (entityType) => {
    setExporting(entityType);
    try {
      const entityName = entityType === "camara" ? "Camara" : "Politico";
      const records = await fetchAll(base44.entities[entityName], "-created_date");
      exportToExcel(entityType, records);
      logExport(entityType === 'camara' ? 'Camara' : 'Politico', entityType, records.length);
      toast({
        title: "Exportação concluída",
        description: `${records.length} registro(s) exportado(s).`,
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Erro ao exportar",
        description: err?.message || "Tente novamente.",
      });
    } finally {
      setExporting(null);
    }
  };

  const sections = [
    {
      entityType: "politico",
      title: "Políticos",
      icon: Users,
      description: "Gerencie a importação e exportação da base de políticos.",
    },
    {
      entityType: "camara",
      title: "Câmaras",
      icon: Building2,
      description: "Gerencie a importação e exportação da base de câmaras.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <FileSpreadsheet className="h-6 w-6 text-primary" />
          Importação / Exportação
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Baixe o modelo Excel, importe registros em lote ou exporte os dados atuais.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.entityType}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-primary" />
                  {section.title}
                </CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => generateTemplate(section.entityType)}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Baixar Modelo
                </Button>

                {isAdmin && (
                  <>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => openImport(section.entityType)}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Importar Excel
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => handleExport(section.entityType)}
                      disabled={exporting === section.entityType}
                    >
                      <FileDown className="h-4 w-4 mr-2" />
                      {exporting === section.entityType ? "Exportando..." : "Exportar Dados"}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!isAdmin && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          A importação e exportação de dados estão disponíveis apenas para gestores e administradores.
        </p>
      )}

      <ImportModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        entityType={modalEntity}
      />
    </div>
  );
}