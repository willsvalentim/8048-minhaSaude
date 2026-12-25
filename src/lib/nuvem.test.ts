import { describe, expect, it } from 'vitest'
import type { Perfil, Registro } from '../tipos'
import { explicarErro, linhaParaPerfil, linhaParaRegistro, perfilParaLinha, registroParaLinha } from './nuvem'

const base = { id: 'r1', perfilId: 'p1', data: '2026-12-25', observacao: '' }

describe('conversão para o banco', () => {
  it.each<Registro>([
    { ...base, tipo: 'glicemia', valor: 98, hora: '08:00', momento: 'Jejum' },
    { ...base, tipo: 'peso', valor: 72.5 },
    { ...base, tipo: 'relogio', origem: 'Samsung', passos: 0, sonoMinutos: 420, batimentos: 60 },
    { ...base, tipo: 'relogio', origem: 'Xiaomi', batimentos: 60 },
  ])('o registro volta igual: $tipo', (registro) => {
    expect(linhaParaRegistro(registroParaLinha(registro))).toStrictEqual(registro)
  })
  it.each<Perfil>([
    { id: 'p1', nome: 'Ana' },
    { id: 'p1', nome: 'Ana', faixas: { minimo: 70, maximoJejum: 99, maximoDepois: 139 }, metas: { naFaixa: 80 } },
  ])('o perfil volta igual', (perfil) => {
    expect(linhaParaPerfil(perfilParaLinha(perfil))).toStrictEqual(perfil)
  })
})

describe('mensagens de erro', () => {
  it('explica os casos comuns', () => {
    expect(explicarErro({ message: 'TypeError: Failed to fetch' })).toContain('Sem conexão')
    expect(explicarErro({ code: 'PGRST205', message: '' })).toContain('supabase/migrations')
    expect(explicarErro({ code: 'XX', message: '' })).toContain('XX')
    expect(explicarErro(null)).not.toBe('')
  })
})