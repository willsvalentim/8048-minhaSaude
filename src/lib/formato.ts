import type { Registro } from '../tipos'

const doisDigitos = (n: number) => String(n).padStart(2, '0')

export function dataISO(d: Date): string {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

export function horaLocal(d: Date): string {
  return `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
}

export function diasAtras(dias: number, hoje = new Date()): string {
  return dataISO(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias))
}

/** Dias de uma data AAAA-MM-DD até outra. Negativo se a segunda vier antes. */
export function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000)
}

export function dataBR(iso: string): string {
  return iso.split('-').reverse().join('/')
}

export function numeroBR(n: number, casas = 0): string {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
}

export function duracao(minutos: number): string {
  return `${Math.floor(minutos / 60)} h ${doisDigitos(minutos % 60)} min`
}

export function descreverRegistro(r: Registro): string {
  if (r.tipo === 'glicemia') return `${numeroBR(r.valor)} mg/dL, ${r.momento.toLowerCase()}`
  if (r.tipo === 'peso') return `${numeroBR(r.valor, 1)} kg`
  const partes: string[] = []
  if (r.passos !== undefined) partes.push(`${numeroBR(r.passos)} passos`)
  if (r.sonoMinutos !== undefined) partes.push(`${duracao(r.sonoMinutos)} de sono`)
  if (r.batimentos !== undefined) partes.push(`${r.batimentos} bpm`)
  return partes.join(', ')
}

/** Do mais recente para o mais antigo. */
export function maisRecentePrimeiro(a: Registro, b: Registro): number {
  const chave = (r: Registro) => r.data + (r.tipo === 'glicemia' ? r.hora : '')
  return chave(b).localeCompare(chave(a))
}
