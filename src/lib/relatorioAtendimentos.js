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

// ===== Cores do branding Anhangá =====
const PRIMARY_M = [28, 31, 36]; // #1C1F24
const ACCENT_M = [217, 35, 35]; // #D92323
const MUTED_M = [131, 129, 126]; // #83817E
const BORDER_M = [226, 232, 240];
const ZEBRA_M = [248, 250, 252];
const GREEN_M = [22, 163, 74];
const RED_M = [220, 38, 38];

const formatBRL = (n) =>
  (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/**
 * Gera um PDF com o relatório mensal de atendimentos por colaborador.
 * @param {Object} report - retorno da ação getRelatorioMensal do backend
 */
export function gerarRelatorioMensalPDF(report) {
  if (!report || !report.periodo) return;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;

  const { periodo, escopo, colaborador, colaboradores, global, rankings, semAtividade } = report;

  let y = 0;
  const drawHeader = () => {
    doc.setFillColor(...PRIMARY_M);
    doc.rect(0, 0, pageW, 78, "F");
    doc.setFillColor(...ACCENT_M);
    doc.rect(0, 78, pageW, 4, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("CRM Anhangá", margin, 34);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("Relatório Mensal de Atendimentos", margin, 54);
    doc.setFontSize(9);
    doc.text(
      `Gerado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
      pageW - margin, 34, { align: "right" }
    );
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(periodo.label, pageW - margin, 54, { align: "right" });
    y = 104;
  };

  const drawFooter = () => {
    const page = doc.getNumberOfPages();
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.text("CRM Anhangá • Relatório Mensal de Atendimentos", margin, pageH - 20);
    doc.text(`Página ${page}`, pageW - margin, pageH - 20, { align: "right" });
  };

  const ensureSpace = (needed) => {
    if (y + needed > pageH - 50) {
      drawFooter();
      doc.addPage();
      y = margin;
    }
  };

  drawHeader();

  // Escopo
  doc.setTextColor(...MUTED_M);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const escopoTxt = escopo === "consolidado"
    ? "Escopo: Consolidado (todos os colaboradores)"
    : `Escopo: Individual — ${colaborador?.nome || "—"}`;
  doc.text(escopoTxt, margin, y);
  y += 16;

  // KPIs
  doc.setTextColor(...PRIMARY_M);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Indicadores do mês", margin, y);
  y += 8;
  doc.setDrawColor(...BORDER_M);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);
  y += 14;

  const kpis = [
    { label: "Atendimentos", value: String(global.totalAtendimentos), delta: global.crescimentoAtendimentos },
    { label: "Deals criados", value: String(global.dealsCriados) },
    { label: "Deals ganhos", value: String(global.dealsGanhos) },
    { label: "Taxa de conversão", value: `${global.taxaConversao}%` },
    { label: "Pipeline", value: formatBRL(global.valorPipeline) },
    { label: "Valor fechado", value: formatBRL(global.valorFechado), delta: global.crescimentoValor },
  ];
  const colW = contentW / 3;
  const rowH = 46;
  kpis.forEach((k, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = margin + col * colW;
    const cy = y + row * rowH;
    doc.setFillColor(...ZEBRA_M);
    doc.roundedRect(x + 4, cy, colW - 12, rowH - 8, 4, 4, "F");
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(k.label.toUpperCase(), x + 14, cy + 14);
    doc.setTextColor(...PRIMARY_M);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(k.value, x + 14, cy + 34);
    if (k.delta !== undefined) {
      doc.setFontSize(8);
      doc.setTextColor(...(k.delta >= 0 ? GREEN_M : RED_M));
      const sign = k.delta > 0 ? "+" : "";
      doc.text(`${sign}${k.delta}%`, x + 14 + doc.getTextWidth(k.value) + 6, cy + 34);
    }
  });
  y += rowH * 2 + 8;

  // Por tipo
  ensureSpace(60);
  doc.setTextColor(...PRIMARY_M);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Atendimentos por tipo", margin, y);
  y += 6;
  doc.setDrawColor(...BORDER_M);
  doc.line(margin, y, pageW - margin, y);
  y += 14;
  doc.setFontSize(9);
  let xT = margin;
  TIPOS_ATENDIMENTO.forEach((t) => {
    const count = global.porTipo?.[t.value] || 0;
    if (count === 0) return;
    const txt = `${t.label}: ${count}`;
    if (xT + doc.getTextWidth(txt) > pageW - margin) { xT = margin; y += 14; }
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.text(`${t.label}:`, xT, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY_M);
    doc.text(String(count), xT + doc.getTextWidth(`${t.label}: `), y);
    xT += doc.getTextWidth(txt) + 22;
  });
  y += 18;

  // Por status
  ensureSpace(60);
  doc.setTextColor(...PRIMARY_M);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Atendimentos por status", margin, y);
  y += 6;
  doc.setDrawColor(...BORDER_M);
  doc.line(margin, y, pageW - margin, y);
  y += 14;
  doc.setFontSize(9);
  let xS = margin;
  STATUS_ATENDIMENTO.forEach((s) => {
    const count = global.porStatus?.[s.value] || 0;
    if (count === 0) return;
    const txt = `${s.label}: ${count}`;
    if (xS + doc.getTextWidth(txt) > pageW - margin) { xS = margin; y += 14; }
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.text(`${s.label}:`, xS, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY_M);
    doc.text(String(count), xS + doc.getTextWidth(`${s.label}: `), y);
    xS += doc.getTextWidth(txt) + 22;
  });
  y += 20;

  // Tabela de colaboradores (consolidado)
  if (escopo === "consolidado" && colaboradores && colaboradores.length > 0) {
    ensureSpace(60);
    doc.setTextColor(...PRIMARY_M);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Desempenho por colaborador", margin, y);
    y += 6;
    doc.setDrawColor(...BORDER_M);
    doc.line(margin, y, pageW - margin, y);
    y += 8;

    const headers = ["Colaborador", "Atend.", "Deals", "Ganhos", "Pipeline", "Fechado", "Conv."];
    const colWidths = [150, 50, 45, 50, 85, 85, 45];
    const rowH2 = 18;

    doc.setFillColor(...PRIMARY_M);
    doc.rect(margin, y, contentW, rowH2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    let cxh = margin + 6;
    headers.forEach((h, i) => { doc.text(h, cxh, y + 12); cxh += colWidths[i]; });
    y += rowH2;

    colaboradores.forEach((c, idx) => {
      ensureSpace(rowH2 + 4);
      if (idx % 2 === 1) {
        doc.setFillColor(...ZEBRA_M);
        doc.rect(margin, y, contentW, rowH2, "F");
      }
      doc.setTextColor(...PRIMARY_M);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      const cells = [
        shorten(c.nome, 26),
        String(c.totalAtendimentos),
        String(c.dealsCriados),
        String(c.dealsGanhos),
        formatBRL(c.valorPipeline),
        formatBRL(c.valorFechado),
        `${c.taxaConversao}%`,
      ];
      let cx = margin + 6;
      cells.forEach((c2, i) => { doc.text(String(c2), cx, y + 12); cx += colWidths[i]; });
      y += rowH2;
    });
    y += 8;
  }

  // Rankings (consolidado)
  if (escopo === "consolidado") {
    const drawRanking = (title, list, valueFn) => {
      if (!list || list.length === 0) return;
      ensureSpace(50);
      doc.setTextColor(...PRIMARY_M);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(title, margin, y);
      y += 6;
      doc.setDrawColor(...BORDER_M);
      doc.line(margin, y, pageW - margin, y);
      y += 14;
      doc.setFontSize(9);
      list.forEach((item, i) => {
        ensureSpace(16);
        doc.setTextColor(...MUTED_M);
        doc.setFont("helvetica", "normal");
        doc.text(`${i + 1}.`, margin, y);
        doc.setTextColor(...PRIMARY_M);
        doc.text(shorten(item.nome, 40), margin + 18, y);
        doc.setFont("helvetica", "bold");
        doc.text(valueFn(item), pageW - margin, y, { align: "right" });
        y += 14;
      });
      y += 8;
    };
    drawRanking("Ranking — Atendimentos", rankings?.topByAtend, (i) => `${i.totalAtendimentos} atend.`);
    drawRanking("Ranking — Valor fechado", rankings?.topByValor, (i) => formatBRL(i.valorFechado));
    drawRanking("Ranking — Conversão", rankings?.topByConv, (i) => `${i.taxaConversao}%`);

    if (semAtividade && semAtividade.length > 0) {
      ensureSpace(40);
      doc.setTextColor(...RED_M);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Sem atividade no mês", margin, y);
      y += 6;
      doc.setDrawColor(...BORDER_M);
      doc.line(margin, y, pageW - margin, y);
      y += 14;
      doc.setFontSize(9);
      doc.setTextColor(...MUTED_M);
      doc.setFont("helvetica", "normal");
      let xA = margin;
      semAtividade.forEach((s) => {
        const txt = shorten(s.nome, 22);
        if (xA + doc.getTextWidth(txt) > pageW - margin) { xA = margin; y += 14; }
        doc.text(txt, xA, y);
        xA += doc.getTextWidth(txt) + 16;
      });
      y += 16;
    }
  }

  doc.setDrawColor(...BORDER_M);
  doc.line(margin, y, pageW - margin, y);
  drawFooter();

  const nomeArquivo = `relatorio-mensal-${periodo.mes}-${periodo.ano}.pdf`;
  doc.save(nomeArquivo);
}