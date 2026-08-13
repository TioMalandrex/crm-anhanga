export const CARGOS = [
  { value: "vereador", label: "Vereador(a)", camara: "Câmara Municipal" },
  { value: "deputado_estadual", label: "Deputado(a) Estadual", camara: "Assembleia Legislativa" },
  { value: "deputado_federal", label: "Deputado(a) Federal", camara: "Câmara dos Deputados" },
  { value: "deputado_distrital", label: "Deputado(a) Distrital", camara: "Câmara Legislativa" },
];

export const PARTIDOS = [
  "PT", "PL", "PSDB", "MDB", "PP", "PDT", "PTB", "PSB", "PCdoB", "PSOL",
  "REPUBLICANOS", "CIDADANIA", "PV", "PSD", "NOVO", "UNIÃO", "PODE",
  "SOLIDARIEDADE", "AGIR", "DC", "PRD", "PROS", "PSC", "PMN", "PMB",
  "PRTB", "REDE", "Patriota", "PSTU", "PCB"
];

export const REGIOES = ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"];

export const ESTADOS = [
  { uf: "AC", nome: "Acre", regiao: "Norte" },
  { uf: "AL", nome: "Alagoas", regiao: "Nordeste" },
  { uf: "AP", nome: "Amapá", regiao: "Norte" },
  { uf: "AM", nome: "Amazonas", regiao: "Norte" },
  { uf: "BA", nome: "Bahia", regiao: "Nordeste" },
  { uf: "CE", nome: "Ceará", regiao: "Nordeste" },
  { uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste" },
  { uf: "ES", nome: "Espírito Santo", regiao: "Sudeste" },
  { uf: "GO", nome: "Goiás", regiao: "Centro-Oeste" },
  { uf: "MA", nome: "Maranhão", regiao: "Nordeste" },
  { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste" },
  { uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste" },
  { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste" },
  { uf: "PA", nome: "Pará", regiao: "Norte" },
  { uf: "PB", nome: "Paraíba", regiao: "Nordeste" },
  { uf: "PR", nome: "Paraná", regiao: "Sul" },
  { uf: "PE", nome: "Pernambuco", regiao: "Nordeste" },
  { uf: "PI", nome: "Piauí", regiao: "Nordeste" },
  { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste" },
  { uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste" },
  { uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul" },
  { uf: "RO", nome: "Rondônia", regiao: "Norte" },
  { uf: "RR", nome: "Roraima", regiao: "Norte" },
  { uf: "SC", nome: "Santa Catarina", regiao: "Sul" },
  { uf: "SP", nome: "São Paulo", regiao: "Sudeste" },
  { uf: "SE", nome: "Sergipe", regiao: "Nordeste" },
  { uf: "TO", nome: "Tocantins", regiao: "Norte" },
];

export const NIVEIS_INTERESSE = [
  { value: "alto", label: "Alto", color: "emerald", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "medio", label: "Médio", color: "amber", badgeClass: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "baixo", label: "Baixo", color: "rose", badgeClass: "bg-rose-50 text-rose-700 border-rose-200" },
  { value: "nao_respondeu", label: "Não respondeu", color: "slate", badgeClass: "bg-slate-100 text-slate-600 border-slate-200" },
];

export const STATUS_POLITICO = [
  { value: "ativo", label: "Ativo", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "inativo", label: "Inativo", badgeClass: "bg-slate-100 text-slate-500 border-slate-200" },
];

export const ETAPAS_FUNIL = [
  { value: "prospeccao", label: "Prospecção", color: "#94a3b8" },
  { value: "contato_feito", label: "Contato Feito", color: "#3b82f6" },
  { value: "demonstracao", label: "Demonstração", color: "#8b5cf6" },
  { value: "proposta_enviada", label: "Proposta Enviada", color: "#f59e0b" },
  { value: "cliente", label: "Cliente", color: "#10b981" },
];

export const DEAL_STATUS = [
  { value: "nova", label: "Nova", badgeClass: "bg-slate-100 text-slate-600 border-slate-200" },
  { value: "em_andamento", label: "Em andamento", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "perdida", label: "Perdida", badgeClass: "bg-rose-50 text-rose-700 border-rose-200" },
];

export const TIPOS_ATENDIMENTO = [
  { value: "reuniao", label: "Reunião", icon: "Users" },
  { value: "ligacao", label: "Ligação", icon: "Phone" },
  { value: "email", label: "E-mail", icon: "Mail" },
  { value: "whatsapp", label: "WhatsApp", icon: "MessageCircle" },
  { value: "visita", label: "Visita", icon: "MapPin" },
  { value: "encontro", label: "Encontro", icon: "Handshake" },
  { value: "outro", label: "Outro", icon: "MoreHorizontal" },
];

export const STATUS_ATENDIMENTO = [
  { value: "agendado", label: "Agendado", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "realizado", label: "Realizado", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "cancelado", label: "Cancelado", badgeClass: "bg-rose-50 text-rose-700 border-rose-200" },
];

export const getLabel = (options, value) => options.find((o) => o.value === value)?.label || value || "—";

export const getEstadoByUf = (uf) => ESTADOS.find((e) => e.uf === uf);

export const getCamaraByCargo = (cargo) => CARGOS.find((c) => c.value === cargo)?.camara || "";