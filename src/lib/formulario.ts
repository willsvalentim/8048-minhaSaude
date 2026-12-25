import type { Momento, Origem, Registro, TipoRegistro } from '../tipos'
import { dataISO, horaLocal } from './formato'

/** Os campos do formulário são texto: só viram número depois de validados. */
export interface Campos {
  valor: string
  momento: Momento
  origem: Origem
  passos: string
  sonoHoras: string
  sonoMinutos: string
  batimentos: string
  data: string
  hora: string
  observacao: string
}

export function camposVazios(agora = new Date()): Campos {
  return {
    valor: '', momento: 'Jejum', origem: 'Samsung', passos: '', sonoHoras: '', sonoMinutos: '',
    batimentos: '', data: dataISO(agora), hora: horaLocal(agora), observacao: '',
  }
}

export function camposDoRegistro(r: Registro): Campos {
  const campos = { ...camposVazios(), data: r.data, observacao: r.observacao }
  if (r.tipo === 'glicemia') return { ...campos, valor: String(r.valor), momento: r.momento, hora: r.hora }
  if (r.tipo === 'peso') return { ...campos, valor: String(r.valor).replace('.', ',') }
  return {
    ...campos,
    origem: r.origem,
    passos: r.passos === undefined ? '' : String(r.passos),
    sonoHoras: r.sonoMinutos === undefined ? '' : String(Math.floor(r.sonoMinutos / 60)),
    sonoMinutos: r.sonoMinutos === undefined ? '' : String(r.sonoMinutos % 60),
    batimentos: r.batimentos === undefined ? '' : String(r.batimentos),
  }
}

/** Aceita vírgula ou ponto como separador decimal. Devolve null se não for um número. */
export function lerNumero(texto: string): number | null {
  const t = texto.trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null
}

export function lerInteiro(texto: string, min: number, max: number): number | null {
  const n = lerNumero(texto)
  return n !== null && Number.isInteger(n) && n >= min && n <= max ? n : null
}

type Resultado = { ok: true; registro: Registro } | { ok: false; erro: string }

export function criarRegistro(
  tipo: TipoRegistro, campos: Campos, id: string, perfilId: string, hoje = dataISO(new Date()),
): Resultado {
  const falha = (erro: string): Resultado => ({ ok: false, erro })
  if (!campos.data) return falha('Escolha a data.')
  if (campos.data > hoje) return falha('A data não pode ser no futuro.')
  const base = { id, perfilId, data: campos.data, observacao: campos.observacao.trim() }

  if (tipo === 'glicemia') {
    const valor = lerInteiro(campos.valor, 20, 600)
    if (valor === null) return falha('Digite a glicemia com um número inteiro de 20 a 600.')
    if (!campos.hora) return falha('Informe a hora da medição.')
    return { ok: true, registro: { ...base, tipo, valor, hora: campos.hora, momento: campos.momento } }
  }

  if (tipo === 'peso') {
    const valor = lerNumero(campos.valor)
    if (valor === null || valor < 1 || valor > 400) {
      return falha('Digite o peso com um número de 1 a 400. Exemplo: 72,5.')
    }
    return { ok: true, registro: { ...base, tipo, valor: Math.round(valor * 10) / 10 } }
  }

  const registro: Registro = { ...base, tipo, origem: campos.origem }
  if (campos.passos.trim()) {
    const passos = lerInteiro(campos.passos, 0, 100000)
    if (passos === null) return falha('Digite os passos com um número inteiro de 0 a 100000, sem ponto.')
    registro.passos = passos
  }
  if (campos.sonoHoras.trim() || campos.sonoMinutos.trim()) {
    const horas = lerInteiro(campos.sonoHoras.trim() || '0', 0, 23)
    const minutos = lerInteiro(campos.sonoMinutos.trim() || '0', 0, 59)
    if (horas === null || minutos === null) {
      return falha('Digite o sono com horas de 0 a 23 e minutos de 0 a 59.')
    }
    registro.sonoMinutos = horas * 60 + minutos
  }
  if (campos.batimentos.trim()) {
    const batimentos = lerInteiro(campos.batimentos, 20, 250)
    if (batimentos === null) return falha('Digite os batimentos com um número inteiro de 20 a 250.')
    registro.batimentos = batimentos
  }
  if (registro.passos === undefined && registro.sonoMinutos === undefined && registro.batimentos === undefined) {
    return falha('Preencha passos, sono ou batimentos.')
  }
  return { ok: true, registro }
}
