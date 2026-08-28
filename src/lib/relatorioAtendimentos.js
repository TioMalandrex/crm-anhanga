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
 * @param {Object} camaraMap - mapa de camara_id -> nome da câmara
 * @param {Object} filtros - filtros aplicados { busca, tipo, status, entidade }
 */
export function gerarRelatorioAtendimentosPDF(atendimentos, politicoMap, camaraMap = {}, filtros = {}) {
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
  const temFiltro = filtros.busca || filtros.tipo || filtros.status || filtros.entidade;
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
    if (filtros.entidade) partes.push(`Entidade: ${filtros.entidade === "camara" ? "Câmara" : "Político"}`);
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
  const headers = ["Data", "Entidade", "Tipo", "Assunto", "Status", "Resp."];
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

    const type = a.atendimento_type || (a.politico_id ? "politico" : "camara");
    const nome = type === "camara" ? (camaraMap[a.camara_id] || "—") : (politicoMap[a.politico_id] || "—");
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
const PRIMARY_M = [28, 31, 36];      // #1C1F24
const ACCENT_M  = [217, 35, 35];     // #D92323
const ACCENT2_M = [180, 20, 20];     // vermelho escuro
const MUTED_M   = [131, 129, 126];   // #83817E
const BORDER_M  = [226, 232, 240];
const ZEBRA_M   = [248, 250, 252];
const GREEN_M   = [22, 163, 74];
const ORANGE_M  = [234, 88, 12];
const RED_M     = [220, 38, 38];
const WHITE     = [255, 255, 255];
const LIGHT_BG  = [242, 241, 237];   // #f2f1ed
const DARK_CARD = [38, 42, 50];

const formatBRL = (n) =>
  (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0 });

// Helper: desenha um retângulo com borda esquerda colorida (card estilo dashboard)
const drawAccentCard = (doc, x, y, w, h, accentColor, bgColor = ZEBRA_M) => {
  doc.setFillColor(...bgColor);
  doc.roundedRect(x, y, w, h, 3, 3, "F");
  doc.setFillColor(...accentColor);
  doc.rect(x, y, 3, h, "F");
};

// Helper: barra de progresso
const drawBar = (doc, x, y, w, h, pct, barColor, bgColor = BORDER_M) => {
  doc.setFillColor(...bgColor);
  doc.roundedRect(x, y, w, h, 2, 2, "F");
  const filled = Math.max(w * Math.min(pct, 1), pct > 0 ? 4 : 0);
  if (filled > 0) {
    doc.setFillColor(...barColor);
    doc.roundedRect(x, y, filled, h, 2, 2, "F");
  }
};

// Helper: seção com título
const drawSection = (doc, title, x, y, w, accentColor = ACCENT_M) => {
  doc.setFillColor(...accentColor);
  doc.rect(x, y, 3, 16, "F");
  doc.setTextColor(...PRIMARY_M);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(title, x + 10, y + 12);
  return y + 22;
};

/**
 * Gera um PDF com o relatório mensal de atendimentos por colaborador.
 * @param {Object} report - retorno da ação getRelatorioMensal do backend
 */
export function gerarRelatorioMensalPDF(report) {
  if (!report || !report.periodo) return;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentW = pageW - margin * 2;

  const { periodo, escopo, colaborador, colaboradores, global, rankings, semAtividade } = report;

  let y = 0;

  // ── CABEÇALHO ──────────────────────────────────────────────
  const drawHeader = () => {
    // Fundo escuro grande
    doc.setFillColor(...PRIMARY_M);
    doc.rect(0, 0, pageW, 90, "F");
    // Faixa vermelha inferior
    doc.setFillColor(...ACCENT_M);
    doc.rect(0, 90, pageW, 5, "F");

    // Logo placeholder — círculo vermelho com "A"
    doc.setFillColor(...ACCENT_M);
    doc.circle(margin + 18, 38, 14, "F");
    doc.setTextColor(...WHITE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("A", margin + 18, 43, { align: "center" });

    // Título
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("CRM Anhangá", margin + 38, 34);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(200, 200, 200);
    doc.text("Relatório Mensal de Atendimentos", margin + 38, 50);

    // Direita: período em destaque
    doc.setFillColor(...ACCENT_M);
    doc.roundedRect(pageW - margin - 130, 18, 130, 28, 4, 4, "F");
    doc.setTextColor(...WHITE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(periodo.label, pageW - margin - 65, 36, { align: "center" });

    // Data de geração
    doc.setTextColor(180, 180, 180);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `Gerado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
      pageW - margin, 60, { align: "right" }
    );

    // Tag de escopo
    const escopoTxt = escopo === "consolidado"
      ? "Consolidado — todos os colaboradores"
      : `Individual — ${colaborador?.nome || "—"}`;
    doc.setFillColor(50, 55, 65);
    doc.roundedRect(margin, 62, doc.getTextWidth(escopoTxt) + 16, 16, 3, 3, "F");
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(8);
    doc.text(escopoTxt, margin + 8, 73);

    y = 114;
  };

  const drawFooter = () => {
    const page = doc.getNumberOfPages();
    doc.setFillColor(...LIGHT_BG);
    doc.rect(0, pageH - 32, pageW, 32, "F");
    doc.setFillColor(...ACCENT_M);
    doc.rect(0, pageH - 32, pageW, 2, "F");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.text("CRM Anhangá • Relatório Mensal de Atendimentos", margin, pageH - 14);
    doc.text(`Página ${page}`, pageW - margin, pageH - 14, { align: "right" });
  };

  const ensureSpace = (needed) => {
    if (y + needed > pageH - 50) {
      drawFooter();
      doc.addPage();
      y = margin;
    }
  };

  drawHeader();

  // ── KPIs ────────────────────────────────────────────────────
  ensureSpace(130);
  y = drawSection(doc, "Indicadores do Mês", margin, y, contentW);
  y += 4;

  const kpis = [
    { label: "Atendimentos",     value: String(global.totalAtendimentos), delta: global.crescimentoAtendimentos, accent: ACCENT_M },
    { label: "Deals Criados",    value: String(global.dealsCriados),      accent: [59, 130, 246] },
    { label: "Deals Ganhos",     value: String(global.dealsGanhos),       accent: GREEN_M },
    { label: "Taxa de Conversão",value: `${global.taxaConversao}%`,       accent: [168, 85, 247] },
    { label: "Pipeline",         value: formatBRL(global.valorPipeline),  accent: ORANGE_M },
    { label: "Valor Fechado",    value: formatBRL(global.valorFechado),   delta: global.crescimentoValor, accent: GREEN_M },
  ];

  const kpiCols = 3;
  const kpiColW = contentW / kpiCols;
  const kpiH = 52;
  kpis.forEach((k, i) => {
    const col = i % kpiCols;
    const row = Math.floor(i / kpiCols);
    const x = margin + col * kpiColW;
    const cy = y + row * (kpiH + 6);
    drawAccentCard(doc, x + 2, cy, kpiColW - 8, kpiH, k.accent);
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(k.label.toUpperCase(), x + 14, cy + 14);
    doc.setTextColor(...PRIMARY_M);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(k.value, x + 14, cy + 38);
    if (k.delta !== undefined) {
      const valueWidth = doc.getTextWidth(k.value); // medido com fonte 18
      const sign = k.delta > 0 ? "+" : "";
      const deltaColor = k.delta >= 0 ? GREEN_M : RED_M;
      doc.setFontSize(8);
      doc.setTextColor(...deltaColor);
      doc.text(`${sign}${k.delta}%`, x + 14 + valueWidth + 6, cy + 38);
    }
  });
  y += 2 * (kpiH + 6) + 16;

  // ── DISTRIBUIÇÃO POR TIPO (barras) ──────────────────────────
  const tipoData = TIPOS_ATENDIMENTO.map((t) => ({
    label: t.label,
    count: global.porTipo?.[t.value] || 0,
  })).filter((t) => t.count > 0);

  if (tipoData.length > 0) {
    ensureSpace(40 + tipoData.length * 22);
    y = drawSection(doc, "Atendimentos por Tipo", margin, y, contentW);
    const maxT = Math.max(...tipoData.map((t) => t.count), 1);
    const barW = contentW * 0.45;
    tipoData.forEach((t) => {
      ensureSpace(22);
      doc.setTextColor(...PRIMARY_M);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(t.label, margin, y + 10);
      drawBar(doc, margin + 110, y + 3, barW, 10, t.count / maxT, ACCENT_M);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...PRIMARY_M);
      doc.text(String(t.count), margin + 110 + barW + 8, y + 11);
      y += 20;
    });
    y += 8;
  } else {
    ensureSpace(50);
    y = drawSection(doc, "Atendimentos por Tipo", margin, y, contentW);
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Nenhum atendimento registrado no período.", margin, y + 10);
    y += 26;
  }

  // ── DISTRIBUIÇÃO POR STATUS (barras) ───────────────────────
  const statusData = STATUS_ATENDIMENTO.map((s) => ({
    label: s.label,
    count: global.porStatus?.[s.value] || 0,
    color: s.value === "realizado" ? GREEN_M : s.value === "cancelado" ? RED_M : ORANGE_M,
  })).filter((s) => s.count > 0);

  if (statusData.length > 0) {
    ensureSpace(40 + statusData.length * 22);
    y = drawSection(doc, "Atendimentos por Status", margin, y, contentW);
    const maxS = Math.max(...statusData.map((s) => s.count), 1);
    const barW2 = contentW * 0.45;
    statusData.forEach((s) => {
      ensureSpace(22);
      doc.setTextColor(...PRIMARY_M);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(s.label, margin, y + 10);
      drawBar(doc, margin + 110, y + 3, barW2, 10, s.count / maxS, s.color);
      doc.setFont("helvetica", "bold");
      doc.text(String(s.count), margin + 110 + barW2 + 8, y + 11);
      y += 20;
    });
    y += 8;
  } else {
    ensureSpace(50);
    y = drawSection(doc, "Atendimentos por Status", margin, y, contentW);
    doc.setTextColor(...MUTED_M);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Nenhum atendimento registrado no período.", margin, y + 10);
    y += 26;
  }

  // ── TABELA DE COLABORADORES (consolidado) ──────────────────
  if (escopo === "consolidado" && colaboradores && colaboradores.length > 0) {
    ensureSpace(60);
    y = drawSection(doc, "Desempenho por Colaborador", margin, y, contentW);
    y += 2;

    const headers = ["Colaborador", "Atend.", "Deals", "Ganhos", "Pipeline", "Fechado", "Conv."];
    const colWidths = [148, 48, 44, 50, 86, 86, 48];
    const rowH2 = 20;

    // Cabeçalho da tabela
    doc.setFillColor(...PRIMARY_M);
    doc.roundedRect(margin, y, contentW, rowH2, 3, 3, "F");
    doc.setTextColor(...WHITE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    let cxh = margin + 8;
    headers.forEach((h, i) => { doc.text(h, cxh, y + 13); cxh += colWidths[i]; });
    y += rowH2;

    colaboradores.forEach((c, idx) => {
      ensureSpace(rowH2 + 4);
      const bg = idx % 2 === 1 ? ZEBRA_M : WHITE;
      doc.setFillColor(...bg);
      doc.rect(margin, y, contentW, rowH2, "F");

      // linha separadora sutil
      doc.setDrawColor(...BORDER_M);
      doc.setLineWidth(0.5);
      doc.line(margin, y + rowH2, margin + contentW, y + rowH2);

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
      let cx = margin + 8;
      cells.forEach((cell, i) => {
        // Atendimentos e ganhos com cor semafórica
        if (i === 1 && Number(c.totalAtendimentos) > 0) doc.setTextColor(...GREEN_M);
        else if (i === 3 && Number(c.dealsGanhos) > 0) doc.setTextColor(...GREEN_M);
        else doc.setTextColor(...PRIMARY_M);
        doc.text(String(cell), cx, y + 13);
        cx += colWidths[i];
      });
      y += rowH2;
    });

    // Linha de total
    doc.setFillColor(...LIGHT_BG);
    doc.rect(margin, y, contentW, rowH2, "F");
    doc.setFillColor(...ACCENT_M);
    doc.rect(margin, y, 3, rowH2, "F");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY_M);
    doc.setFontSize(8);
    const totals = [
      "TOTAL",
      String(colaboradores.reduce((s, c) => s + (c.totalAtendimentos || 0), 0)),
      String(colaboradores.reduce((s, c) => s + (c.dealsCriados || 0), 0)),
      String(colaboradores.reduce((s, c) => s + (c.dealsGanhos || 0), 0)),
      formatBRL(colaboradores.reduce((s, c) => s + (c.valorPipeline || 0), 0)),
      formatBRL(colaboradores.reduce((s, c) => s + (c.valorFechado || 0), 0)),
      `${global.taxaConversao}%`,
    ];
    let cxt = margin + 8;
    totals.forEach((t, i) => { doc.text(t, cxt, y + 13); cxt += colWidths[i]; });
    y += rowH2 + 12;
  }

  // ── RANKINGS (consolidado) ──────────────────────────────────
  if (escopo === "consolidado") {
    const MEDAL_COLORS = [
      [234, 179, 8],   // ouro
      [148, 163, 184], // prata
      [180, 100, 50],  // bronze
    ];

    const drawRanking = (title, list, valueFn) => {
      if (!list || list.length === 0) return;
      ensureSpace(30 + list.length * 28);
      y = drawSection(doc, title, margin, y, contentW);

      const rW = (contentW - 8) / Math.min(list.length, 3);
      list.slice(0, 3).forEach((item, i) => {
        const rx = margin + i * rW + 4;
        const medalC = MEDAL_COLORS[i] || MUTED_M;
        // Card
        drawAccentCard(doc, rx, y, rW - 8, 44, medalC);
        // Medalha
        doc.setFillColor(...medalC);
        doc.circle(rx + 14, y + 14, 8, "F");
        doc.setTextColor(...WHITE);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text(String(i + 1), rx + 14, y + 18, { align: "center" });
        // Nome
        doc.setTextColor(...PRIMARY_M);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(shorten(item.nome, 18), rx + 28, y + 16);
        // Valor
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(...medalC[0] > 200 ? PRIMARY_M : medalC);
        doc.text(valueFn(item), rx + 14, y + 36);
      });
      y += 52;
    };

    drawRanking("Ranking — Atendimentos",  rankings?.topByAtend, (i) => `${i.totalAtendimentos} atend.`);
    drawRanking("Ranking — Valor Fechado", rankings?.topByValor, (i) => formatBRL(i.valorFechado));
    drawRanking("Ranking — Taxa de Conversão", rankings?.topByConv, (i) => `${i.taxaConversao}%`);

    // ── SEM ATIVIDADE ────────────────────────────────────────
    if (semAtividade && semAtividade.length > 0) {
      ensureSpace(50 + Math.ceil(semAtividade.length / 3) * 40);
      y = drawSection(doc, "Sem Atividade no Mês", margin, y, contentW, RED_M);

      const sW = (contentW - 8) / 3;
      semAtividade.forEach((s, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        if (col === 0 && row > 0) ensureSpace(38);
        const sx = margin + col * sW + 4;
        const sy = y + row * 38;
        drawAccentCard(doc, sx, sy, sW - 8, 30, RED_M, [255, 245, 245]);
        doc.setTextColor(...RED_M);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.text(shorten(s.nome, 20), sx + 12, sy + 18);
      });
      y += Math.ceil(semAtividade.length / 3) * 38 + 10;
    }
  }

  // ── RODAPÉ FINAL ────────────────────────────────────────────
  ensureSpace(20);
  doc.setDrawColor(...ACCENT_M);
  doc.setLineWidth(1.5);
  doc.line(margin, y, pageW - margin, y);
  drawFooter();

  const nomeArquivo = `relatorio-mensal-${periodo.mes}-${periodo.ano}.pdf`;
  doc.save(nomeArquivo);
}