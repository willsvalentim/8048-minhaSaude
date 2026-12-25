import { describe, expect, it } from 'vitest'
import type { Dados, Registro } from '../tipos'
import { lerDados } from './armazenamento'
import { camposDoRegistro, camposVazios, criarRegistro, lerNumero } from './formulario'
import { montarGrafico } from './grafico'

const HOJE = '2026-12-25'
const criar = (tipo: Registro['tipo'], campos: object) =>
  criarRegistro(tipo, { ...camposVazios(new Date(2026, 11, 25, 8, 0)), ...campos }, 'r1', 'p1', HOJE)

describe('formulário', () => {
  it('lê números com vírgula ou ponto', () => {
    expect(lerNumero('72,5')).toBe(72.5)
    expect(lerNumero(' 72.5 ')).toBe(72.5)
    expect(lerNumero('')).toBeNull()
    expect(lerNumero('7a')).toBeNull()
    expect(lerNumero('-5')).toBeNull()
  })
  it('aceita uma glicemia válida', () => {
    expect(criar('glicemia', { valor: '98' })).toEqual({
      ok: true,
      registro: { id: 'r1', perfilId: 'p1', tipo: 'glicemia', valor: 98, momento: 'Jejum', data: HOJE, hora: '08:00', observacao: '' },
    })
  })
  it.each(['', '19', '601', '98,5', 'abc'])('recusa a glicemia "%s"', (valor) => {
    expect(criar('glicemia', { valor }).ok).toBe(false)
  })
  it('recusa data futura', () => {
    expect(criar('peso', { valor: '70', data: '2026-12-26' }).ok).toBe(false)
  })
  it('exige ao menos uma medida do relógio e guarda só as preenchidas', () => {
    expect(criar('relogio', {}).ok).toBe(false)
    const r = criar('relogio', { sonoHoras: '7' })
    expect(r.ok && r.registro).toMatchObject({ sonoMinutos: 420 })
    expect(r.ok && 'passos' in r.registro).toBe(false)
  })
  it('editar sem mudar nada devolve o mesmo registro', () => {
    const r = criar('relogio', { passos: '0', sonoHoras: '6', sonoMinutos: '5', batimentos: '60', observacao: 'ok' })
    if (!r.ok) throw new Error(r.erro)
    expect(criarRegistro('relogio', camposDoRegistro(r.registro), 'r1', 'p1', HOJE)).toEqual(r)
  })
})

describe('cópia de segurança', () => {
  const dados: Dados = {
    versao: 1, perfilAtualId: 'p1', perfis: [{ id: 'p1', nome: 'Ana' }],
    registros: [{ id: 'r1', perfilId: 'p1', tipo: 'peso', valor: 70, data: HOJE, observacao: '' }],
  }
  const ler = (d: unknown) => lerDados(JSON.stringify(d))
  it('restaura o que foi exportado', () => expect(ler(dados)).toEqual(dados))
  it('recusa conteúdo inválido', () => {
    expect(lerDados('nada')).toBeNull()
    expect(ler({ ...dados, versao: 2 })).toBeNull()
    expect(ler({ ...dados, registros: [{ ...dados.registros[0], valor: '70' }] })).toBeNull()
    expect(ler({ ...dados, registros: [{ ...dados.registros[0], perfilId: 'outro' }] })).toBeNull()
    expect(ler({ ...dados, registros: [dados.registros[0], dados.registros[0]] })).toBeNull()
  })
  it('escolhe um perfil existente se o atual não existir', () => {
    expect(ler({ ...dados, perfilAtualId: 'x' })?.perfilAtualId).toBe('p1')
  })
})

describe('gráfico', () => {
  const peso = (data: string, valor: number): Registro => ({ id: data, perfilId: 'p1', tipo: 'peso', valor, data, observacao: '' })
  const hoje = new Date(2026, 11, 25, 9, 0)
  it('usa só o período, em ordem de data', () => {
    const g = montarGrafico([peso('2026-12-25', 71), peso('2026-12-19', 73), peso('2026-12-18', 90)], 'peso', 7, 'Jejum', hoje)
    expect(g.pontos.map((p) => p.valor)).toEqual([73, 71])
    expect(g.pontos.every((p) => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100)).toBe(true)
  })
  it('termina no último digitado quando há dois no mesmo dia', () => {
    const g = montarGrafico([peso('2026-12-25', 72.1), peso('2026-12-25', 72.5)], 'peso', 7, 'Jejum', hoje)
    expect(g.pontos.map((p) => p.valor)).toEqual([72.5, 72.1])
  })
  it('funciona com um único valor', () => {
    const g = montarGrafico([peso('2026-12-25', 70)], 'peso', 7, 'Jejum', hoje)
    expect(g.marcas.map((m) => m.valor)).toEqual([70, 71])
  })
})
