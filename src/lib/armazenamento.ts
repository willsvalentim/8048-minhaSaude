import { MOMENTOS, ORIGENS } from '../tipos'
import type { Dados } from '../tipos'

/** Onde o app guardava tudo antes de usar o Supabase. */
const CHAVE = 'minha-saude'
const CHAVE_PERFIL = 'minha-saude-perfil'

type Objeto = Record<string, unknown>
const ehObjeto = (x: unknown): x is Objeto => typeof x === 'object' && x !== null && !Array.isArray(x)
const ehTexto = (x: unknown): x is string => typeof x === 'string'
const ehNumero = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0
const ehNumeroOuVazio = (x: unknown) => x === undefined || ehNumero(x)
const semRepetir = (ids: unknown[]) => new Set(ids).size === ids.length

const ehData = (x: unknown) => ehTexto(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x))

function ehFaixas(x: unknown): boolean {
  return ehObjeto(x) && ehNumero(x.minimo) && ehNumero(x.maximoJejum) && ehNumero(x.maximoDepois)
}

function ehMetas(x: unknown): boolean {
  if (!ehObjeto(x) || !ehNumeroOuVazio(x.naFaixa) || !ehNumeroOuVazio(x.registrosSemana)) return false
  if (x.naFaixa === 0 || x.registrosSemana === 0) return false
  if (x.peso === undefined) return true
  return ehObjeto(x.peso) && ehNumero(x.peso.alvo) && ehNumeroOuVazio(x.peso.inicial)
    && (x.peso.prazo === undefined || ehData(x.peso.prazo))
}

function ehPerfil(x: unknown): boolean {
  return ehObjeto(x) && ehTexto(x.id) && x.id !== '' && ehTexto(x.nome) && x.nome.trim() !== ''
    && (x.faixas === undefined || ehFaixas(x.faixas)) && (x.metas === undefined || ehMetas(x.metas))
}

function ehRegistro(x: unknown, idsPerfis: Set<unknown>): boolean {
  if (!ehObjeto(x) || !ehTexto(x.id) || !idsPerfis.has(x.perfilId) || !ehTexto(x.observacao)) return false
  if (!ehData(x.data)) return false
  if (x.tipo === 'glicemia') {
    return ehNumero(x.valor) && ehTexto(x.hora) && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.hora)
      && MOMENTOS.some((m) => m === x.momento)
  }
  if (x.tipo === 'peso') return ehNumero(x.valor)
  return x.tipo === 'relogio' && ORIGENS.some((o) => o === x.origem)
    && ehNumeroOuVazio(x.passos) && ehNumeroOuVazio(x.sonoMinutos) && ehNumeroOuVazio(x.batimentos)
}

/** Lê um texto JSON e só devolve dados se tudo estiver no formato esperado. */
export function lerDados(texto: string): Dados | null {
  let x: unknown
  try {
    x = JSON.parse(texto)
  } catch {
    return null
  }
  if (!ehObjeto(x) || x.versao !== 1 || !Array.isArray(x.perfis) || !Array.isArray(x.registros)) return null
  if (!x.perfis.every(ehPerfil)) return null
  const ids = x.perfis.map((p: Objeto) => p.id)
  const conjunto = new Set<unknown>(ids)
  if (!semRepetir(ids) || !x.registros.every((r) => ehRegistro(r, conjunto))) return null
  if (!semRepetir(x.registros.map((r: Objeto) => r.id))) return null
  const dados = x as unknown as Dados
  return { ...dados, perfilAtualId: conjunto.has(x.perfilAtualId) ? dados.perfilAtualId : (dados.perfis[0]?.id ?? null) }
}

/** Dados salvos neste navegador antes de o app ter contas. */
export function lerDadosLocais(): Dados | null {
  try {
    const dados = lerDados(localStorage.getItem(CHAVE) ?? '')
    return dados?.perfis.length ? dados : null
  } catch {
    return null
  }
}

export function apagarDadosLocais() {
  localStorage.removeItem(CHAVE)
}

export function lerPerfilEmUso(): string | null {
  try {
    return localStorage.getItem(CHAVE_PERFIL)
  } catch {
    return null
  }
}

export function guardarPerfilEmUso(id: string | null) {
  try {
    if (id === null) localStorage.removeItem(CHAVE_PERFIL)
    else localStorage.setItem(CHAVE_PERFIL, id)
  } catch {
    // Sem armazenamento, a escolha vale só até fechar a página.
  }
}

export function novoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}
