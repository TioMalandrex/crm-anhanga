import { jsPDF } from "jspdf";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO, getLabel } from "@/lib/constants";

const PRIMARY = [30, 41, 59]; // slate-800
const MUTED = [100, 116, 139]; // slate-500
const BORDER = [226, 232, 240]; // slate-200
const ZEBRA = [248, 250, 252]; // slate-50

const formatData = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const shorten = (str, max) => {
  if (!str) return "—";
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
};

/**
 * Gera um PDF com o relatório de atendimentos.
 * @param {Array} atendimentos - lista de atendimentos (já filtrada)
 * @param {Object} politicoMap - mapa de politico_id -> nome do político
 * @param {Object} filtros - filtros aplicados { busca, tipo, status }
 */
export function gerarRelatorioAtendimentosPDF(atendimentos, politicoMap, filtros = {}) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;

  const tipoLabel = (v) => getLabel(TIPOS_ATENDIMENTO, v);
  const statusLabel = (v) => getLabel(STATUS_ATENDIMENTO, v);

  // Cabeçalho
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, pageW, 70, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("PoliticCRM", margin, 32);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text("Relatório de Atendimentos", margin, 50);
  doc.setFontSize(9);
  doc.text(
    `Gerado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
    pageW - margin,
    32,
    { align: "right" }
  );

  let y = 90;

  // Resumo de filtros
  const temFiltro = filtros.busca || filtros.tipo || filtros.status;
  if (temFiltro) {
    doc.setTextColor(...MUTED);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Filtros aplicados:", margin, y);
    doc.setFont("helvetica", "normal");
    const partes = [];
    if (filtros.busca) partes.push(`Busca: "${filtros.busca}"`);
    if (filtros.tipo) partes.push(`Tipo: ${tipoLabel(filtros.tipo)}`);
    if (filtros.status) partes.push(`Status: ${statusLabel(filtros.status)}`);
    doc.text(partes.join("  •  "), margin + 95, y);
    y += 18;
  }

  // Resumo estatístico
  const total = atendimentos.length;
  const porStatus = STATUS_ATENDIMENTO.map((s) => ({
    label: s.label,
    count: atendimentos.filter((a) => a.status === s.value).length,
  }));
  const porTipo = TIPOS_ATENDIMENTO.map((t) => ({
    label: t.label,
    count: atendimentos.filter((a) => a.tipo === t.value).length,
  })).filter((t) => t.count > 0);

  doc.setTextColor(...PRIMARY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`${total} atendimento(s)`, margin, y);
  y += 6;

  // Linha separadora
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);
  y += 14;

  // Cards de resumo (status)
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text("Por status:", margin, y);
  let xStatus = margin + 50;
  porStatus.forEach((s) => {
    doc.setFont("helvetica", "normal");
    doc.text(`${s.label}:`, xStatus, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY);
    doc.text(String(s.count), xStatus + doc.getTextWidth(`${s.label}: `), y);
    xStatus += doc.getTextWidth(`${s.label}: ${s.count}`) + 18;
    doc.setTextColor(...MUTED);
  });

  y += 14;
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.text("Por tipo:", margin, y);
  let xTipo = margin + 45;
  porTipo.forEach((t) => {
    doc.text(`${t.label}:`, xTipo, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY);
    doc.text(String(t.count), xTipo + doc.getTextWidth(`${t.label}: `), y);
    xTipo += doc.getTextWidth(`${t.label}: ${t.count}`) + 18;
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
  });
  y += 20;

  // Tabela
  const headers = ["Data", "Político", "Tipo", "Assunto", "Status", "Resp."];
  const colWidths = [80, 110, 65, 150, 65, 75];
  const rowH = 20;

  const drawHeader = () => {
    doc.setFillColor(...PRIMARY);
    doc.rect(margin, y, contentW, rowH, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    let cx = margin + 6;
    headers.forEach((h, i) => {
      doc.text(h, cx, y + 13);
      cx += colWidths[i];
    });
    y += rowH;
  };

  const drawRow = (a, idx) => {
    if (y + rowH > pageH - 50) {
      drawFooter();
      doc.addPage();
      y = margin;
      drawHeader();
    }

    if (idx % 2 === 1) {
      doc.setFillColor(...ZEBRA);
      doc.rect(margin, y, contentW, rowH, "F");
    }

    doc.setTextColor(...PRIMARY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    const nome = politicoMap[a.politico_id] || "—";
    const cells = [
      formatData(a.data),
      shorten(nome, 22),
      tipoLabel(a.tipo),
      shorten(a.assunto, 38),
      statusLabel(a.status),
      shorten(a.responsavel, 16),
    ];

    let cx = margin + 6;
    cells.forEach((c, i) => {
      doc.text(String(c), cx, y + 13);
      cx += colWidths[i];
    });

    y += rowH;
  };

  const drawFooter = () => {
    const page = doc.getNumberOfPages();
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.text("PoliticCRM • Relatório de Atendimentos", margin, pageH - 20);
    doc.text(`Página ${page}`, pageW - margin, pageH - 20, { align: "right" });
  };

  drawHeader();
  atendimentos.forEach((a, i) => drawRow(a, i));

  // Linha final
  doc.setDrawColor(...BORDER);
  doc.line(margin, y, pageW - margin, y);

  drawFooter();

  const nomeArquivo = `relatorio-atendimentos-${new Date()
    .toISOString()
    .slice(0, 10)}.pdf`;
  doc.save(nomeArquivo);
}