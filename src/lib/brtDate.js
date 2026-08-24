// Helper de fuso horário de Brasília (America/Sao_Paulo, UTC-3 fixo, sem horário de verão).
// Todas as funções operam com offset fixo -03:00, independente do fuso do navegador.

const BRT_TZ = "America/Sao_Paulo";

// Extrai componentes de data/hora em Brasília a partir de um ISO ou Date.
function getBRTParts(input) {
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: BRT_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")) === 24 ? 0 : Number(get("hour")),
    minute: Number(get("minute")),
    second: Number(get("second")),
  };
}

// Retorna a data/hora atual como Date (ponto no tempo UTC).
export function nowBRT() {
  return new Date();
}

// Converte um ISO para string 'YYYY-MM-DD' em horário de Brasília.
export function brtDayKey(input) {
  const p = getBRTParts(input);
  if (!p) return "";
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

// Converte um ISO para string 'YYYY-MM' em horário de Brasília.
export function brtMonthKey(input) {
  const p = getBRTParts(input);
  if (!p) return "";
  return `${p.year}-${String(p.month).padStart(2, "0")}`;
}

// Retorna 00:00 de Brasília de uma data como ponto no tempo UTC (03:00 UTC).
// Aceita Date, ISO, ou um { year, month, day } (month 1-12).
export function brtStartOfDay(input) {
  let p;
  if (input && typeof input === "object" && !(input instanceof Date) && "year" in input) {
    p = input;
  } else {
    p = getBRTParts(input);
  }
  if (!p) return null;
  // 00:00 BRT = 03:00 UTC
  return new Date(Date.UTC(p.year, p.month - 1, p.day, 3, 0, 0));
}

// Compara se um ISO cai no mesmo dia (Brasília) que uma data selecionada (YYYY-MM-DD).
export function isSameBRTDay(isoDate, dateStr) {
  if (!isoDate || !dateStr) return false;
  return brtDayKey(isoDate) === dateStr;
}

// Converte um valor de datetime-local (YYYY-MM-DDTHH:mm) interpretado em Brasília para ISO UTC.
// Garante que '14:00' digitado vire 14:00 BRT = 17:00 UTC, independente do fuso do navegador.
export function brtLocalToISO(localStr) {
  if (!localStr) return new Date().toISOString();
  // Anexa o offset -03:00 explícito para forçar interpretação em Brasília
  return new Date(localStr + "-03:00").toISOString();
}

// Converte um ISO UTC para string datetime-local (YYYY-MM-DDTHH:mm) em horário de Brasília.
export function isoToBRTLocal(iso) {
  if (!iso) {
    // Default: agora em Brasília
    const p = getBRTParts(new Date());
    return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
  }
  const p = getBRTParts(iso);
  if (!p) return "";
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}