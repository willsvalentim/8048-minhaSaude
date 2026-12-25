export const MOMENTOS = ['Jejum', 'Antes da refeição', 'Após a refeição', 'Ao dormir', 'Outro'] as const
export type Momento = (typeof MOMENTOS)[number]

export const ORIGENS = ['Samsung', 'Xiaomi', 'Outro'] as const
export type Origem = (typeof ORIGENS)[number]

/** Limites da glicemia, em mg/dL. Os valores dos limites contam como dentro da faixa. */
export interface Faixas {
  minimo: number
  /** Para jejum e antes da refeição. */
  maximoJejum: number
  /** Para os outros momentos. */
  maximoDepois: number
}

/** Só existem as metas que a pessoa definiu. */
export interface Metas {
  /** "inicial" é o peso de quando a meta foi definida, se já havia algum. */
  peso?: { alvo: number; inicial?: number; prazo?: string }
  /** Porcentagem das glicemias dentro da faixa. */
  naFaixa?: number
  registrosSemana?: number
}

export interface Perfil {
  id: string
  nome: string
  /** Sem este campo, valem as faixas padrão. */
  faixas?: Faixas
  metas?: Metas
}

interface RegistroBase {
  id: string
  perfilId: string
  /** Data local no formato AAAA-MM-DD. */
  data: string
  observacao: string
}

export interface RegistroGlicemia extends RegistroBase {
  tipo: 'glicemia'
  /** Em mg/dL. */
  valor: number
  /** Hora local no formato HH:MM. */
  hora: string
  momento: Momento
}

export interface RegistroPeso extends RegistroBase {
  tipo: 'peso'
  /** Em kg. */
  valor: number
}

export interface RegistroRelogio extends RegistroBase {
  tipo: 'relogio'
  origem: Origem
  passos?: number
  sonoMinutos?: number
  /** Batimentos em repouso, em bpm. */
  batimentos?: number
}

// O campo "tipo" diz ao TypeScript quais campos cada registro tem.
export type Registro = RegistroGlicemia | RegistroPeso | RegistroRelogio
export type TipoRegistro = Registro['tipo']

export const NOMES_TIPO: Record<TipoRegistro, string> = {
  glicemia: 'Glicemia',
  peso: 'Peso',
  relogio: 'Relógio',
}

export interface Dados {
  versao: 1
  perfis: Perfil[]
  registros: Registro[]
  perfilAtualId: string | null
}
