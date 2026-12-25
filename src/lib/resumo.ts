import type { Faixas, Momento, Registro, RegistroGlicemia } from '../tipos'
import { diasAtras } from './formato'

/** Referências gerais. Cada pessoa pode trocar pelos valores indicados pelo médico. */
export const FAIXAS_PADRAO: Faixas = { minimo: 70, maximoJejum: 99, maximoDepois: 139 }

/** Valor de período que significa "sem limite de data". */
export const TUDO = 0
export const PERIODOS = [
  { valor: 7, nome: '7 dias' },
  { valor: 30, nome: '30 dias' },
  { valor: 90, nome: '90 dias' },
  { valor: 365, nome: '1 ano' },
  { valor: TUDO, nome: 'Tudo' },
]

/** Hoje conta como o primeiro dia do período. */
export function noPeriodo(registros: Registro[], dias: number, hoje = new Date()): Registro[] {
  if (dias === TUDO) return registros
  const inicio = diasAtras(dias - 1, hoje)
  return registros.filter((r) => r.data >= inicio)
}

export function maximoDoMomento(momento: Momento, faixas: Faixas): number {
  return momento === 'Jejum' || momento === 'Antes da refeição' ? faixas.maximoJejum : faixas.maximoDepois
}

export function situacaoDaGlicemia(r: RegistroGlicemia, faixas: Faixas): 'abaixo' | 'dentro' | 'acima' {
  if (r.valor < faixas.minimo) return 'abaixo'
  return r.valor > maximoDoMomento(r.momento, faixas) ? 'acima' : 'dentro'
}

function resumirValores(valores: number[]) {
  return {
    total: valores.length,
    media: valores.reduce((soma, v) => soma + v, 0) / valores.length,
    menor: Math.min(...valores),
    maior: Math.max(...valores),
  }
}

export function resumirGlicemia(registros: Registro[], faixas: Faixas) {
  const lista = registros.filter((r) => r.tipo === 'glicemia')
  if (lista.length === 0) return null
  const contar = (situacao: string) => lista.filter((r) => situacaoDaGlicemia(r, faixas) === situacao).length
  return {
    ...resumirValores(lista.map((r) => r.valor)),
    abaixo: contar('abaixo'),
    acima: contar('acima'),
    // Arredonda para baixo: 79,6% não pode aparecer como 80%.
    naFaixa: Math.floor((contar('dentro') * 100) / lista.length),
  }
}

/** Espera os registros do mais recente para o mais antigo. */
export function resumirPeso(registros: Registro[]) {
  const valores = registros.filter((r) => r.tipo === 'peso').map((r) => r.valor)
  if (valores.length === 0) return null
  const variacao = valores.length < 2 ? null : Math.round((valores[0] - valores[valores.length - 1]) * 10) / 10
  return { ...resumirValores(valores), variacao }
}
