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
  { value: "alto", label: "Alto", color: "primary", badgeClass: "bg-primary/10 text-primary border-primary/20" },
  { value: "medio", label: "Médio", color: "muted", badgeClass: "bg-muted-foreground/15 text-muted-foreground border-muted-foreground/20" },
  { value: "baixo", label: "Baixo", color: "dark", badgeClass: "bg-foreground/10 text-foreground/60 border-foreground/20" },
  { value: "nao_respondeu", label: "Não respondeu", color: "neutral", badgeClass: "bg-muted text-muted-foreground border-border" },
];

export const STATUS_POLITICO = [
  { value: "ativo", label: "Ativo", badgeClass: "bg-primary/10 text-primary border-primary/20" },
  { value: "inativo", label: "Inativo", badgeClass: "bg-muted-foreground/15 text-muted-foreground border-muted-foreground/20" },
];

export const ETAPAS_FUNIL = [
  { value: "prospeccao", label: "Prospecção", color: "#83817E" },
  { value: "contato_feito", label: "Contato Feito", color: "#D92323" },
  { value: "demonstracao", label: "Demonstração", color: "#1C1F24" },
  { value: "proposta_enviada", label: "Proposta Enviada", color: "rgba(217, 35, 35, 0.5)" },
  { value: "cliente", label: "Cliente", color: "#D92323" },
];

export const DEAL_STATUS = [
  { value: "nova", label: "Nova", badgeClass: "bg-muted text-muted-foreground border-border" },
  { value: "em_andamento", label: "Em andamento", badgeClass: "bg-primary/10 text-primary border-primary/20" },
  { value: "perdida", label: "Perdida", badgeClass: "bg-foreground/10 text-foreground/60 border-foreground/20" },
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
  { value: "agendado", label: "Agendado", badgeClass: "bg-primary/10 text-primary border-primary/20" },
  { value: "realizado", label: "Realizado", badgeClass: "bg-foreground/10 text-foreground/60 border-foreground/20" },
  { value: "cancelado", label: "Cancelado", badgeClass: "bg-muted-foreground/15 text-muted-foreground border-muted-foreground/20" },
];

export const getLabel = (options, value) => options.find((o) => o.value === value)?.label || value || "—";

export const getEstadoByUf = (uf) => ESTADOS.find((e) => e.uf === uf);

export const getCamaraByCargo = (cargo) => CARGOS.find((c) => c.value === cargo)?.camara || "";