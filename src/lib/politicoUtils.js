/**
 * Calcula o status efetivo de um político com base no modo configurado.
 * - modo "manual": retorna o valor armazenado em politico.status
 * - modo "automatico": deriva das datas de mandato (dentro do período = ativo)
 */
export function calcularStatusPolitico(politico) {
  if (!politico) return "ativo";

  if (politico.modo_status === "manual") {
    return politico.status || "ativo";
  }

  // Modo automático: baseado nas datas de mandato
  const hoje = new Date();
  const inicio = politico.mandato_inicio ? new Date(politico.mandato_inicio) : null;
  const fim = politico.mandato_fim ? new Date(politico.mandato_fim) : null;

  // Sem datas de mandato: assume ativo
  if (!inicio && !fim) return "ativo";

  if (inicio && fim) {
    return hoje >= inicio && hoje <= fim ? "ativo" : "inativo";
  }
  if (inicio) {
    return hoje >= inicio ? "ativo" : "inativo";
  }
  // só fim
  return hoje <= fim ? "ativo" : "inativo";
}