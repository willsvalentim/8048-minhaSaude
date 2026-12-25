import type { Momento, Registro } from '../tipos'
import { diasAtras, diasEntre, duracao, numeroBR } from './formato'

export const MEDIDAS = {
  glicemia: { nome: 'Glicemia', unidade: 'mg/dL', cor: 'var(--glicemia)', casas: 0, passo: 10 },
  peso: { nome: 'Peso', unidade: 'kg', cor: 'var(--peso)', casas: 1, passo: 1 },
  passos: { nome: 'Passos', unidade: 'passos', cor: 'var(--relogio)', casas: 0, passo: 1000 },
  sono: { nome: 'Sono', unidade: 'h', cor: 'var(--relogio)', casas: 1, passo: 1 },
  batimentos: { nome: 'Batimentos', unidade: 'bpm', cor: 'var(--relogio)', casas: 0, passo: 5 },
} as const
export type Medida = keyof typeof MEDIDAS

export interface Ponto {
  data: string
  valor: number
  /** Posição em porcentagem da área do gráfico. */
  x: number
  y: number
}

export function valorDaMedida(r: Registro, medida: Medida, momento: Momento): number | undefined {
  if (medida === 'glicemia') return r.tipo === 'glicemia' && r.momento === momento ? r.valor : undefined
  if (medida === 'peso') return r.tipo === 'peso' ? r.valor : undefined
  if (r.tipo !== 'relogio') return undefined
  if (medida === 'passos') return r.passos
  if (medida === 'sono') return r.sonoMinutos === undefined ? undefined : r.sonoMinutos / 60
  return r.batimentos
}

export function textoDoValor(valor: number, medida: Medida): string {
  if (medida === 'sono') return duracao(Math.round(valor * 60))
  return `${numeroBR(valor, MEDIDAS[medida].casas)} ${MEDIDAS[medida].unidade}`
}

/** Quantos dias o gráfico precisa mostrar para caber o registro mais antigo da medida. */
export function diasDeTudo(registros: Registro[], medida: Medida, momento: Momento, hoje = new Date()): number {
  const datas = registros.filter((r) => valorDaMedida(r, medida, momento) !== undefined).map((r) => r.data).sort()
  return Math.max(7, datas.length === 0 ? 0 : diasEntre(datas[0], diasAtras(0, hoje)) + 1)
}

/** Posição da faixa-alvo no gráfico, em porcentagem. Devolve null se ela ficar fora da área. */
export function posicaoDaFaixa(
  marcas: { valor: number }[], minimo: number, maximo: number,
): { topo: number; altura: number } | null {
  if (marcas.length < 2) return null
  const base = marcas[0].valor
  const alto = marcas[marcas.length - 1].valor
  const de = Math.max(minimo, base)
  const ate = Math.min(maximo, alto)
  if (de >= ate) return null
  return { topo: ((alto - ate) / (alto - base)) * 100, altura: ((ate - de) / (alto - base)) * 100 }
}

/**
 * Transforma os registros do período em pontos e marcas do eixo vertical.
 * Espera os registros do mais recente para o mais antigo.
 */
export function montarGrafico(
  registros: Registro[], medida: Medida, dias: number, momento: Momento, hoje = new Date(),
): { inicio: string; pontos: Ponto[]; marcas: { valor: number; y: number }[] } {
  const inicio = diasAtras(dias - 1, hoje)
  const fim = diasAtras(0, hoje)
  const instante = (data: string, hora: string) => new Date(`${data}T${hora}:00`).getTime()

  const itens = registros
    .flatMap((r) => {
      const valor = valorDaMedida(r, medida, momento)
      if (valor === undefined || r.data < inicio || r.data > fim) return []
      return [{ data: r.data, valor, t: instante(r.data, r.tipo === 'glicemia' ? r.hora : '12:00') }]
    })
    .reverse() // em caso de empate, o último digitado fica no fim da linha
    .sort((a, b) => a.t - b.t)
  if (itens.length === 0) return { inicio, pontos: [], marcas: [] }

  const { passo } = MEDIDAS[medida]
  const valores = itens.map((i) => i.valor)
  const min = Math.floor(Math.min(...valores) / passo) * passo
  const max = Math.max(Math.ceil(Math.max(...valores) / passo) * passo, min + passo)
  const salto = Math.ceil((max - min) / passo / 4) * passo
  const quantidade = Math.ceil((max - min) / salto)
  const topo = min + quantidade * salto
  const y = (valor: number) => 100 - ((valor - min) / (topo - min)) * 100
  const t0 = instante(inicio, '00:00')
  const t1 = instante(fim, '23:59')

  return {
    inicio,
    pontos: itens.map((i) => ({ data: i.data, valor: i.valor, x: ((i.t - t0) / (t1 - t0)) * 100, y: y(i.valor) })),
    marcas: Array.from({ length: quantidade + 1 }, (_, i) => ({ valor: min + i * salto, y: y(min + i * salto) })),
  }
}
