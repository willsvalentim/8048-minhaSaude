import type { Faixas, Metas, Registro } from '../tipos'
import { dataISO, diasEntre, numeroBR } from './formato'
import { lerInteiro, lerNumero } from './formulario'
import { noPeriodo, resumirGlicemia } from './resumo'

/** Os campos da tela Metas são texto: só viram número depois de validados. */
export interface CamposMetas {
  minimo: string
  maximoJejum: string
  maximoDepois: string
  pesoAlvo: string
  prazo: string
  naFaixa: string
  registrosSemana: string
}

const texto = (n?: number) => (n === undefined ? '' : String(n).replace('.', ','))

export function camposDasMetas(faixas: Faixas, metas: Metas = {}): CamposMetas {
  return {
    minimo: texto(faixas.minimo),
    maximoJejum: texto(faixas.maximoJejum),
    maximoDepois: texto(faixas.maximoDepois),
    pesoAlvo: texto(metas.peso?.alvo),
    prazo: metas.peso?.prazo ?? '',
    naFaixa: texto(metas.naFaixa),
    registrosSemana: texto(metas.registrosSemana),
  }
}

type Resultado = { ok: true; faixas: Faixas; metas: Metas } | { ok: false; erro: string }

export function lerMetas(campos: CamposMetas, anteriores: Metas = {}, pesoAtual?: number): Resultado {
  const falha = (erro: string): Resultado => ({ ok: false, erro })

  const minimo = lerInteiro(campos.minimo, 20, 600)
  const maximoJejum = lerInteiro(campos.maximoJejum, 20, 600)
  const maximoDepois = lerInteiro(campos.maximoDepois, 20, 600)
  if (minimo === null || maximoJejum === null || maximoDepois === null) {
    return falha('Digite os três limites da glicemia com números inteiros de 20 a 600.')
  }
  if (minimo >= maximoJejum || minimo >= maximoDepois) return falha('O mínimo da glicemia precisa ser menor que os máximos.')

  const metas: Metas = {}
  if (campos.pesoAlvo.trim()) {
    const lido = lerNumero(campos.pesoAlvo)
    if (lido === null || lido < 1 || lido > 400) return falha('Digite o peso-alvo com um número de 1 a 400. Exemplo: 72,5.')
    const alvo = Math.round(lido * 10) / 10
    // Mudar só o prazo não recomeça o progresso.
    const inicial = anteriores.peso?.alvo === alvo ? anteriores.peso.inicial : pesoAtual
    metas.peso = { alvo, ...(inicial !== undefined && { inicial }), ...(campos.prazo && { prazo: campos.prazo }) }
  } else if (campos.prazo) {
    return falha('Preencha o peso-alvo para usar o prazo.')
  }
  if (campos.naFaixa.trim()) {
    const naFaixa = lerInteiro(campos.naFaixa, 1, 100)
    if (naFaixa === null) return falha('Digite a meta de glicemia na faixa com um número inteiro de 1 a 100.')
    metas.naFaixa = naFaixa
  }
  if (campos.registrosSemana.trim()) {
    const registrosSemana = lerInteiro(campos.registrosSemana, 1, 100)
    if (registrosSemana === null) return falha('Digite os registros por semana com um número inteiro de 1 a 100.')
    metas.registrosSemana = registrosSemana
  }
  return { ok: true, faixas: { minimo, maximoJejum, maximoDepois }, metas }
}

export interface Progresso {
  nome: string
  situacao: string
  /** De 0 a 100. */
  porcentagem: number
  mensagem: string
}

function progressoDoPeso(meta: NonNullable<Metas['peso']>, registros: Registro[], hoje: Date): Progresso {
  const nome = 'Peso-alvo'
  const alvo = `${numeroBR(meta.alvo, 1)} kg`
  const pesos = registros.filter((r) => r.tipo === 'peso').map((r) => r.valor)
  if (pesos.length === 0) {
    return { nome, situacao: `Meta: ${alvo}`, porcentagem: 0, mensagem: 'Registre seu peso para acompanhar esta meta.' }
  }
  const atual = pesos[0]
  const inicial = meta.inicial ?? pesos[pesos.length - 1]
  const total = Math.abs(inicial - meta.alvo)
  const andou = inicial > meta.alvo ? inicial - atual : atual - inicial
  const bruta = total === 0 ? (atual === meta.alvo ? 100 : 0) : (andou / total) * 100
  const atingida = total === 0 ? atual === meta.alvo : inicial > meta.alvo ? atual <= meta.alvo : atual >= meta.alvo
  const porcentagem = atingida ? 100 : Math.min(99, Math.max(0, Math.floor(bruta)))
  const situacao = `${numeroBR(atual, 1)} kg, meta ${alvo}`
  if (atingida) return { nome, situacao, porcentagem, mensagem: 'Meta atingida. Parabéns!' }

  const marco = [75, 50, 25].find((m) => porcentagem >= m)
  const partes = [`${numeroBR(Math.abs(atual - meta.alvo), 1)} kg até a meta.`]
  if (marco) partes.unshift(`Você já passou de ${marco}% do caminho.`)
  if (meta.prazo) {
    const dias = diasEntre(dataISO(hoje), meta.prazo)
    partes.push(dias < 0 ? 'O prazo passou. Que tal ajustar a meta?' : dias === 0 ? 'O prazo é hoje.' : `Prazo: ${dias} ${dias === 1 ? 'dia' : 'dias'}.`)
  }
  return { nome, situacao, porcentagem, mensagem: partes.join(' ') }
}

/** Espera os registros do mais recente para o mais antigo. */
export function calcularProgresso(metas: Metas, registros: Registro[], faixas: Faixas, hoje = new Date()): Progresso[] {
  const lista: Progresso[] = []
  if (metas.peso) lista.push(progressoDoPeso(metas.peso, registros, hoje))

  if (metas.naFaixa !== undefined) {
    const naFaixa = resumirGlicemia(noPeriodo(registros, 30, hoje), faixas)?.naFaixa
    lista.push({
      nome: 'Glicemia na faixa (30 dias)',
      situacao: naFaixa === undefined ? `Meta: ${metas.naFaixa}%` : `${naFaixa}%, meta ${metas.naFaixa}%`,
      porcentagem: Math.min(100, Math.floor(((naFaixa ?? 0) * 100) / metas.naFaixa)),
      mensagem: naFaixa === undefined
        ? 'Nenhuma glicemia nos últimos 30 dias.'
        : naFaixa >= metas.naFaixa ? 'Meta atingida. Continue assim!' : 'Cada medição dentro da faixa aproxima você da meta.',
    })
  }

  if (metas.registrosSemana !== undefined) {
    const feitos = noPeriodo(registros, 7, hoje).length
    const faltam = metas.registrosSemana - feitos
    lista.push({
      nome: 'Registros nos últimos 7 dias',
      situacao: `${feitos}, meta ${metas.registrosSemana}`,
      porcentagem: Math.min(100, Math.floor((feitos * 100) / metas.registrosSemana)),
      mensagem: faltam <= 0 ? 'Meta atingida. Boa constância!' : `${faltam === 1 ? 'Falta 1 registro' : `Faltam ${faltam} registros`} para a meta.`,
    })
  }
  return lista
}
