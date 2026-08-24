import * as XLSX from "xlsx";
import {
  CARGOS,
  PARTIDOS,
  REGIOES,
  ESTADOS,
  NIVEIS_INTERESSE,
  STATUS_POLITICO,
  ETAPAS_FUNIL,
} from "@/lib/constants";

// ─── Column definitions ────────────────────────────────────────────
// Each column: { key, label, required, type, options? }
// type: "text" | "enum" | "estado" | "number" | "date"

const MODO_STATUS_OPTIONS = [
  { value: "automatico", label: "Automático" },
  { value: "manual", label: "Manual" },
];

export const POLITICO_COLUMNS = [
  { key: "nome", label: "Nome Completo", required: true, type: "text" },
  { key: "cargo", label: "Cargo", required: true, type: "enum", options: CARGOS },
  { key: "partido", label: "Partido", required: false, type: "text" },
  { key: "camara", label: "Câmara / Casa Legislativa", required: false, type: "text" },
  { key: "cidade", label: "Cidade", required: false, type: "text" },
  { key: "estado", label: "Estado (UF)", required: false, type: "estado" },
  { key: "regiao", label: "Região", required: false, type: "enum", options: REGIOES.map((r) => ({ value: r, label: r })) },
  { key: "telefone", label: "Telefone", required: false, type: "text" },
  { key: "email", label: "E-mail", required: false, type: "text" },
  { key: "nivel_interesse", label: "Nível de Interesse", required: false, type: "enum", options: NIVEIS_INTERESSE },
  { key: "status", label: "Status", required: false, type: "enum", options: STATUS_POLITICO },
  { key: "modo_status", label: "Modo do Status", required: false, type: "enum", options: MODO_STATUS_OPTIONS },
  { key: "foto_url", label: "Foto (URL)", required: false, type: "text" },
  { key: "chefe_gabinete", label: "Chefe de Gabinete", required: false, type: "text" },
  { key: "assessor_contato", label: "Assessor de Contato", required: false, type: "text" },
  { key: "telefone_assessor", label: "Telefone do Assessor", required: false, type: "text" },
  { key: "endereco", label: "Endereço do Gabinete", required: false, type: "text" },
  { key: "mandato_inicio", label: "Início do Mandato", required: false, type: "date" },
  { key: "mandato_fim", label: "Fim do Mandato", required: false, type: "date" },
  { key: "observacoes", label: "Observações", required: false, type: "text" },
  { key: "etapa_funil", label: "Etapa do Funil", required: false, type: "enum", options: ETAPAS_FUNIL },
  { key: "deal_status", label: "Status do Deal", required: false, type: "text" },
  { key: "deal_valor", label: "Valor da Negociação (R$)", required: false, type: "number" },
];

export const CAMARA_COLUMNS = [
  { key: "nome", label: "Nome da Câmara", required: true, type: "text" },
  { key: "cidade", label: "Cidade", required: true, type: "text" },
  { key: "estado", label: "Estado (UF)", required: false, type: "estado" },
  { key: "regiao", label: "Região", required: false, type: "enum", options: REGIOES.map((r) => ({ value: r, label: r })) },
  { key: "num_vereadores", label: "Número de Vereadores", required: false, type: "number" },
  { key: "telefone", label: "Telefone", required: false, type: "text" },
  { key: "endereco", label: "Endereço", required: false, type: "text" },
  { key: "email", label: "E-mail", required: false, type: "text" },
  { key: "site", label: "Site", required: false, type: "text" },
  { key: "presidente", label: "Presidente", required: false, type: "text" },
  { key: "presidente_partido", label: "Partido do Presidente", required: false, type: "text" },
  { key: "vice_presidente_1", label: "1º Vice-Presidente", required: false, type: "text" },
  { key: "vice_presidente_1_partido", label: "Partido do 1º Vice-Presidente", required: false, type: "text" },
  { key: "vice_presidente_2", label: "2º Vice-Presidente", required: false, type: "text" },
  { key: "vice_presidente_2_partido", label: "Partido do 2º Vice-Presidente", required: false, type: "text" },
  { key: "secretario_1", label: "1º Secretário(a)", required: false, type: "text" },
  { key: "secretario_1_partido", label: "Partido do 1º Secretário(a)", required: false, type: "text" },
  { key: "secretario_2", label: "2º Secretário(a)", required: false, type: "text" },
  { key: "secretario_2_partido", label: "Partido do 2º Secretário(a)", required: false, type: "text" },
  { key: "observacoes", label: "Observações", required: false, type: "text" },
  { key: "etapa_funil", label: "Etapa do Funil", required: false, type: "enum", options: ETAPAS_FUNIL },
  { key: "deal_status", label: "Status do Deal", required: false, type: "text" },
  { key: "deal_valor", label: "Valor da Negociação (R$)", required: false, type: "number" },
];

export function getColumns(entityType) {
  return entityType === "camara" ? CAMARA_COLUMNS : POLITICO_COLUMNS;
}

// ─── Enum / Estado resolution ───────────────────────────────────────

function resolveEnum(value, options) {
  const normalized = String(value).toLowerCase().trim();
  let found = options.find((o) => o.label.toLowerCase() === normalized);
  if (found) return found.value;
  found = options.find((o) => o.value.toLowerCase() === normalized);
  if (found) return found.value;
  found = options.find(
    (o) => o.label.toLowerCase().includes(normalized) || normalized.includes(o.label.toLowerCase())
  );
  return found ? found.value : null;
}

function resolveEstado(value) {
  const normalized = String(value).toUpperCase().trim();
  const byUf = ESTADOS.find((e) => e.uf === normalized);
  if (byUf) return byUf.uf;
  const byName = ESTADOS.find((e) => e.nome.toLowerCase() === String(value).toLowerCase().trim());
  return byName ? byName.uf : null;
}

function formatDateForDB(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().split("T")[0];
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  const d = new Date(str);
  if (!isNaN(d)) return d.toISOString().split("T")[0];
  return str;
}

function getValueLabel(value, options) {
  if (value == null) return "";
  const found = options.find((o) => o.value === value);
  return found ? found.label : String(value);
}

// ─── Template generation ────────────────────────────────────────────

const POLITICO_EXAMPLES = [
  [
    "João Silva Santos", "Vereador(a)", "PT", "Câmara Municipal de São Paulo", "São Paulo", "SP",
    "Sudeste", "(11) 98765-4321", "joao.silva@camara.sp.gov.br", "Alto", "Ativo", "Automático",
    "", "Carlos Mendes", "Ana Paula", "(11) 91234-5678", "Viaduto do Chá 15", "2025-01-01", "2028-12-31",
    "Contato inicial realizado", "Contato Feito", "Em Andamento", 15000,
  ],
  [
    "Maria Ferreira Lima", "Deputado(a) Estadual", "PSDB", "Assembleia Legislativa de SP", "Campinas", "SP",
    "Sudeste", "(19) 98123-4567", "maria.lima@alesp.gov.br", "Médio", "Ativo", "Automático",
    "", "Pedro Souza", "", "", "Av. Paulista 2000", "2023-02-01", "2027-01-31",
    "Reunião marcada", "Demonstração", "Em Andamento", 25000,
  ],
  [
    "Carlos Eduardo Pereira", "Vereador(a)", "MDB", "Câmara Municipal de Santos", "Santos", "SP",
    "Sudeste", "(13) 97777-6655", "carlos@santos.sp.gov.br", "Não respondeu", "Ativo", "Automático",
    "", "Fernanda Costa", "", "", "Praça Mauá 100", "2025-01-01", "2028-12-31",
    "Aguardando retorno", "Prospecção", "Nova", "",
  ],
];

const CAMARA_EXAMPLES = [
  [
    "Câmara Municipal de São Paulo", "São Paulo", "SP", "Sudeste", 38, "(11) 3111-9000",
    "Palácio Anchieta - Viaduto do Chá 15", "contato@camara.sp.gov.br", "https://www.camarasaopaulo.sp.gov.br",
    "João Silva Santos", "PT", "Maria Costa", "PSDB", "Roberto Alves", "MDB",
    "Ana Paula Ferreira", "PT", "José Lima", "PSDB", "Reuniões às terças",
    "Contato Feito", "Em Andamento", 50000,
  ],
  [
    "Câmara Municipal de Campinas", "Campinas", "SP", "Sudeste", 33, "(19) 3737-8000",
    "Av. Anchieta 200", "contato@camara.campinas.sp.gov.br", "https://www.campinas.sp.gov.br",
    "Maria Ferreira Lima", "PSDB", "Pedro Alves", "PT", "Sandra Cruz", "MDB",
    "Luís Pereira", "PSDB", "Rita Souza", "PT", "Sessões às quartas",
    "Demonstração", "Em Andamento", 80000,
  ],
  [
    "Câmara Municipal de Santos", "Santos", "SP", "Sudeste", 21, "(13) 3201-9000",
    "Praça Mauá 100", "contato@camara.santos.sp.gov.br", "https://www.santos.sp.gov.br",
    "Carlos Eduardo Pereira", "MDB", "Fernanda Costa", "PT", "Paulo Reis", "PSDB",
    "Beatriz Lima", "MDB", "Marcos Silva", "PT", "Reuniões às quintas",
    "Prospecção", "Nova", "",
  ],
];

function buildInstructionsSheet(columns) {
  const rows = [["CAMPO", "TIPO", "OBRIGATÓRIO", "VALORES ACEITOS"]];
  for (const col of columns) {
    let valores = "Texto livre";
    if (col.type === "enum") valores = col.options.map((o) => o.label).join("; ");
    else if (col.type === "estado") valores = "Sigla (SP) ou nome (São Paulo)";
    else if (col.type === "number") valores = "Número (ex: 15000)";
    else if (col.type === "date") valores = "Data (DD/MM/AAAA ou AAAA-MM-DD)";
    rows.push([
      col.label,
      col.type === "enum" ? "Seleção" : col.type === "estado" ? "UF" : col.type === "number" ? "Número" : col.type === "date" ? "Data" : "Texto",
      col.required ? "Sim" : "Não",
      valores,
    ]);
  }
  return rows;
}

export function generateTemplate(entityType) {
  const columns = getColumns(entityType);
  const header = columns.map((c) => c.label);
  const examples = entityType === "camara" ? CAMARA_EXAMPLES : POLITICO_EXAMPLES;
  const dataRows = [header, ...examples];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(dataRows);
  ws["!cols"] = columns.map((c) => ({ wch: Math.max(c.label.length, 18) }));
  XLSX.utils.book_append_sheet(wb, ws, "Dados");

  const instrRows = buildInstructionsSheet(columns);
  const wsInstr = XLSX.utils.aoa_to_sheet(instrRows);
  wsInstr["!cols"] = [{ wch: 32 }, { wch: 12 }, { wch: 12 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, wsInstr, "Instruções");

  const fileName = `Modelo_${entityType === "camara" ? "Camara" : "Politico"}s.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ─── Export existing data ────────────────────────────────────────────

export function exportToExcel(entityType, records) {
  const columns = getColumns(entityType);
  const header = columns.map((c) => c.label);
  const rows = records.map((r) =>
    columns.map((col) => {
      const val = r[col.key];
      if (col.type === "enum" && val) return getValueLabel(val, col.options);
      return val ?? "";
    })
  );

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  ws["!cols"] = columns.map((c) => ({ wch: Math.max(c.label.length, 18) }));
  XLSX.utils.book_append_sheet(wb, ws, "Dados");

  const fileName = `Exportacao_${entityType === "camara" ? "Camara" : "Politico"}s_${new Date().toISOString().split("T")[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ─── Parse & validate uploaded file ─────────────────────────────────

export async function parseExcelFile(file, entityType) {
  const columns = getColumns(entityType);
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, dateNF: "yyyy-mm-dd" });

  if (rawRows.length < 2) {
    return { valid: [], errors: [{ linha: 1, motivo: "Arquivo vazio ou sem dados" }] };
  }

  const headerRow = rawRows[0].map((h) => String(h).trim());
  const headerMap = {};
  columns.forEach((col) => {
    const idx = headerRow.findIndex((h) => h === col.label);
    if (idx >= 0) headerMap[col.key] = idx;
  });

  const valid = [];
  const errors = [];

  for (let i = 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || row.every((c) => c == null || String(c).trim() === "")) continue;

    const record = {};
    let rowErrors = [];

    for (const col of columns) {
      const idx = headerMap[col.key];
      const rawVal = idx != null ? row[idx] : undefined;
      const strVal = rawVal == null ? "" : String(rawVal).trim();

      if (col.required && strVal === "") {
        rowErrors.push(`"${col.label}" é obrigatório`);
        continue;
      }
      if (strVal === "") continue;

      if (col.type === "enum") {
        const resolved = resolveEnum(strVal, col.options);
        if (!resolved) {
          rowErrors.push(`"${col.label}" inválido: "${strVal}"`);
        } else {
          record[col.key] = resolved;
        }
      } else if (col.type === "estado") {
        const uf = resolveEstado(strVal);
        if (!uf) {
          rowErrors.push(`"${col.label}" inválido: "${strVal}"`);
        } else {
          record[col.key] = uf;
        }
      } else if (col.type === "number") {
        const num = Number(strVal.replace(/[^\d,.-]/g, "").replace(",", "."));
        if (isNaN(num)) {
          rowErrors.push(`"${col.label}" inválido: "${strVal}"`);
        } else {
          record[col.key] = num;
        }
      } else if (col.type === "date") {
        record[col.key] = formatDateForDB(rawVal);
      } else {
        record[col.key] = strVal;
      }
    }

    if (rowErrors.length > 0) {
      errors.push({ linha: i + 1, motivo: rowErrors.join("; ") });
    } else {
      valid.push(record);
    }
  }

  return { valid, errors };
}