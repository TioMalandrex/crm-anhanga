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
  { value: "alto", label: "Alto", color: "green", badgeClass: "bg-green-100 text-green-700 border-green-200" },
  { value: "medio", label: "Médio", color: "orange", badgeClass: "bg-orange-100 text-orange-700 border-orange-200" },
  { value: "baixo", label: "Baixo", color: "red", badgeClass: "bg-red-100 text-red-700 border-red-200" },
  { value: "nao_respondeu", label: "Não respondeu", color: "gray", badgeClass: "bg-gray-100 text-gray-500 border-gray-200" },
];

export const STATUS_POLITICO = [
  { value: "ativo", label: "Ativo", badgeClass: "bg-green-100 text-green-700 border-green-200" },
  { value: "inativo", label: "Inativo", badgeClass: "bg-gray-100 text-gray-500 border-gray-200" },
];

export const ETAPAS_FUNIL = [
  { value: "pesquisa", label: "Pesquisa", color: "#6366f1", badgeClass: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  { value: "prospeccao", label: "Prospecção", color: "#94a3b8", badgeClass: "bg-slate-100 text-slate-600 border-slate-200" },
  { value: "contato_feito", label: "Contato Feito", color: "#eab308", badgeClass: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  { value: "demonstracao", label: "Demonstração", color: "#f97316", badgeClass: "bg-orange-100 text-orange-700 border-orange-200" },
  { value: "proposta_enviada", label: "Proposta Enviada", color: "#ef4444", badgeClass: "bg-red-100 text-red-700 border-red-200" },
  { value: "cliente", label: "Cliente", color: "#16a34a", badgeClass: "bg-green-100 text-green-700 border-green-200" },
];

export const DEAL_STATUS = [
  { value: "nova", label: "Nova", badgeClass: "bg-gray-100 text-gray-500 border-gray-200" },
  { value: "em_andamento", label: "Em andamento", badgeClass: "bg-blue-200 text-blue-800 border-blue-300" },
  { value: "perdida", label: "Perdida", badgeClass: "bg-red-100 text-red-700 border-red-200" },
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
  { value: "agendado", label: "Agendado", badgeClass: "bg-blue-100 text-blue-700 border-blue-200" },
  { value: "realizado", label: "Realizado", badgeClass: "bg-green-100 text-green-700 border-green-200" },
  { value: "cancelado", label: "Cancelado", badgeClass: "bg-red-100 text-red-700 border-red-200" },
];

export const getLabel = (options, value) => options.find((o) => o.value === value)?.label || value || "—";

export const getEstadoByUf = (uf) => ESTADOS.find((e) => e.uf === uf);

export const getCamaraByCargo = (cargo) => CARGOS.find((c) => c.value === cargo)?.camara || "";