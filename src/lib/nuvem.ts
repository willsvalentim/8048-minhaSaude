import type { Dados, Perfil, Registro } from '../tipos'
import { supabase } from './supabase'

/** O que fica no banco. O perfil em uso é uma escolha de cada aparelho. */
export type Conteudo = Pick<Dados, 'perfis' | 'registros'>

type Nulo<T> = { [K in keyof T]: T[K] | null }
type LinhaPerfil = Pick<Perfil, 'id' | 'nome'> & Nulo<Required<Pick<Perfil, 'faixas' | 'metas'>>>

/** Uma linha da tabela "registros": os campos que não são do tipo ficam nulos. */
export interface LinhaRegistro {
  id: string
  perfil_id: string
  tipo: Registro['tipo']
  data: string
  observacao: string
  valor: number | null
  hora: string | null
  momento: string | null
  origem: string | null
  passos: number | null
  sono_minutos: number | null
  batimentos: number | null
}

const COLUNAS_REGISTRO = 'id,perfil_id,tipo,data,observacao,valor,hora,momento,origem,passos,sono_minutos,batimentos'

export function perfilParaLinha(p: Perfil): LinhaPerfil {
  return { id: p.id, nome: p.nome, faixas: p.faixas ?? null, metas: p.metas ?? null }
}

export function linhaParaPerfil(l: LinhaPerfil): Perfil {
  return { id: l.id, nome: l.nome, ...(l.faixas && { faixas: l.faixas }), ...(l.metas && { metas: l.metas }) }
}

export function registroParaLinha(r: Registro): LinhaRegistro {
  const relogio = r.tipo === 'relogio' ? r : undefined
  const glicemia = r.tipo === 'glicemia' ? r : undefined
  return {
    id: r.id,
    perfil_id: r.perfilId,
    tipo: r.tipo,
    data: r.data,
    observacao: r.observacao,
    valor: r.tipo === 'relogio' ? null : r.valor,
    hora: glicemia?.hora ?? null,
    momento: glicemia?.momento ?? null,
    origem: relogio?.origem ?? null,
    passos: relogio?.passos ?? null,
    sono_minutos: relogio?.sonoMinutos ?? null,
    batimentos: relogio?.batimentos ?? null,
  }
}

export function linhaParaRegistro(l: LinhaRegistro): Registro {
  const base = { id: l.id, perfilId: l.perfil_id, data: l.data, observacao: l.observacao }
  // O banco garante que os campos de cada tipo estão preenchidos.
  if (l.tipo === 'glicemia') return { ...base, tipo: l.tipo, valor: l.valor, hora: l.hora, momento: l.momento } as Registro
  if (l.tipo === 'peso') return { ...base, tipo: l.tipo, valor: l.valor } as Registro
  return {
    ...base,
    tipo: l.tipo,
    origem: l.origem,
    ...(l.passos !== null && { passos: l.passos }),
    ...(l.sono_minutos !== null && { sonoMinutos: l.sono_minutos }),
    ...(l.batimentos !== null && { batimentos: l.batimentos }),
  } as Registro
}

/** O Supabase devolve o erro em vez de lançar: aqui ele passa a ser lançado. */
function conferir<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error
  return data
}

export function explicarErro(erro: unknown): string {
  const { code = '', message = '' } = (erro ?? {}) as { code?: string; message?: string }
  if (/fetch|network/i.test(message)) return 'Sem conexão com o servidor. Confira a internet e tente de novo.'
  if (['PGRST205', 'PGRST202', '42P01'].includes(code)) return 'O banco ainda não tem as tabelas do app. Rode no Supabase o arquivo da pasta supabase/migrations.'
  if (/^PGRST30/.test(code) || /jwt/i.test(message)) return 'Sua sessão terminou. Saia e entre de novo.'
  if (code === '23503') return 'Este perfil não existe mais. Ele pode ter sido excluído em outro aparelho.'
  return `O servidor não aceitou o pedido${code && ` (código ${code})`}.`
}

const POR_PAGINA = 1000 // o Supabase devolve no máximo 1000 linhas por vez

export async function buscarTudo(): Promise<Conteudo> {
  const perfis = conferir(await supabase.from('perfis').select('id,nome,faixas,metas').order('ordem')) as LinhaPerfil[]
  const linhas: LinhaRegistro[] = []
  for (let pagina: LinhaRegistro[] | undefined; !pagina || pagina.length === POR_PAGINA;) {
    pagina = conferir(await supabase.from('registros').select(COLUNAS_REGISTRO).order('ordem')
      .range(linhas.length, linhas.length + POR_PAGINA - 1)) as LinhaRegistro[]
    linhas.push(...pagina)
  }
  return { perfis: perfis.map(linhaParaPerfil), registros: linhas.map(linhaParaRegistro) }
}

export async function gravarRegistro(registro: Registro) {
  conferir(await supabase.from('registros').upsert(registroParaLinha(registro), { onConflict: 'user_id,id' }))
}

export async function apagarRegistro(id: string) {
  conferir(await supabase.from('registros').delete().eq('id', id))
}

export async function inserirPerfil(perfil: Perfil) {
  conferir(await supabase.from('perfis').insert(perfilParaLinha(perfil)))
}

export async function alterarPerfil(id: string, mudancas: Partial<Omit<Perfil, 'id'>>) {
  const alterados = conferir(await supabase.from('perfis').update(mudancas).eq('id', id).select('id'))
  if (!alterados?.length) throw { code: '23503' } // já não existe: o mesmo aviso de perfil excluído
}

/** Os registros do perfil são apagados junto, pelo banco. */
export async function apagarPerfil(id: string) {
  conferir(await supabase.from('perfis').delete().eq('id', id))
}

export async function importar({ perfis, registros }: Conteudo, substituir: boolean) {
  conferir(await supabase.rpc('importar_dados', {
    p_perfis: perfis.map(perfilParaLinha),
    p_registros: registros.map(registroParaLinha),
    p_substituir: substituir,
  }))
}
