import { describe, expect, it } from 'vitest'
import type { Momento, Perfil, Registro, RegistroGlicemia } from '../tipos'
import { lerDados } from './armazenamento'
import { diasDeTudo, posicaoDaFaixa } from './grafico'
import { calcularProgresso, camposDasMetas, lerMetas } from './metas'
import { FAIXAS_PADRAO, TUDO, noPeriodo, resumirGlicemia, resumirPeso, situacaoDaGlicemia } from './resumo'

const HOJE = new Date(2026, 11, 25, 9, 0)
const glicemia = (valor: number, momento: Momento = 'Jejum', data = '2026-12-25'): RegistroGlicemia =>
  ({ id: `${data}-${valor}`, perfilId: 'p1', tipo: 'glicemia', valor, momento, hora: '08:00', data, observacao: '' })
const peso = (valor: number, data = '2026-12-25'): Registro =>
  ({ id: `${data}-${valor}`, perfilId: 'p1', tipo: 'peso', valor, data, observacao: '' })

describe('faixa-alvo', () => {
  it.each<[number, Momento, string]>([
    [69, 'Jejum', 'abaixo'], [70, 'Jejum', 'dentro'], [99, 'Jejum', 'dentro'], [100, 'Jejum', 'acima'],
    [100, 'Antes da refeição', 'acima'], [139, 'Após a refeição', 'dentro'], [140, 'Após a refeição', 'acima'],
    [120, 'Ao dormir', 'dentro'], [120, 'Outro', 'dentro'],
  ])('%i em "%s" fica %s', (valor, momento, esperado) => {
    expect(situacaoDaGlicemia(glicemia(valor, momento), FAIXAS_PADRAO)).toBe(esperado)
  })
  it('corta a área do gráfico nos limites do eixo', () => {
    expect(posicaoDaFaixa([{ valor: 80 }, { valor: 120 }], 70, 100)).toEqual({ topo: 50, altura: 50 })
    expect(posicaoDaFaixa([{ valor: 200 }, { valor: 240 }], 70, 100)).toBeNull()
  })
})

describe('resumo', () => {
  it('conta hoje como um dos dias do período', () => {
    const lista = [peso(70), peso(71, '2026-12-19'), peso(72, '2026-12-18')]
    expect(noPeriodo(lista, 7, HOJE)).toHaveLength(2)
    expect(noPeriodo(lista, TUDO, HOJE)).toHaveLength(3)
  })
  it('resume a glicemia sem arredondar a porcentagem para cima', () => {
    expect(resumirGlicemia([glicemia(60), glicemia(90), glicemia(90)], FAIXAS_PADRAO))
      .toEqual({ total: 3, media: 80, menor: 60, maior: 90, abaixo: 1, acima: 0, naFaixa: 66 })
    expect(resumirGlicemia([peso(70)], FAIXAS_PADRAO)).toBeNull()
  })
  it('calcula a variação do peso do mais antigo ao mais recente', () => {
    expect(resumirPeso([peso(70.1), peso(72.4, '2026-12-01')])?.variacao).toBe(-2.3)
    expect(resumirPeso([peso(70)])?.variacao).toBeNull()
  })
  it('o período "Tudo" alcança o registro mais antigo da medida', () => {
    expect(diasDeTudo([peso(70), peso(71, '2026-12-01')], 'peso', 'Jejum', HOJE)).toBe(25)
    expect(diasDeTudo([], 'peso', 'Jejum', HOJE)).toBe(7)
  })
})

describe('formulário de metas', () => {
  const vazios = camposDasMetas(FAIXAS_PADRAO)
  it('aceita só as faixas, sem metas', () => {
    expect(lerMetas(vazios)).toEqual({ ok: true, faixas: FAIXAS_PADRAO, metas: {} })
  })
  it.each([
    { minimo: '' }, { minimo: '99' }, { maximoDepois: '60' }, { pesoAlvo: '0' }, { prazo: '2027-01-01' },
    { naFaixa: '101' }, { registrosSemana: '0' },
  ])('recusa %o', (campos) => {
    expect(lerMetas({ ...vazios, ...campos }).ok).toBe(false)
  })
  it('só recomeça o progresso se o peso-alvo mudar', () => {
    const anteriores = { peso: { alvo: 70, inicial: 80 } }
    const ler = (campos: object) => {
      const r = lerMetas({ ...vazios, ...campos }, anteriores, 75)
      return r.ok && r.metas.peso
    }
    expect(ler({ pesoAlvo: '70', prazo: '2027-01-01' })).toEqual({ alvo: 70, inicial: 80, prazo: '2027-01-01' })
    expect(ler({ pesoAlvo: '68,5' })).toEqual({ alvo: 68.5, inicial: 75 })
  })
})

describe('progresso', () => {
  const doPeso = (inicial: number, alvo: number, atual: number, prazo?: string) =>
    calcularProgresso({ peso: { inicial, alvo, prazo } }, [peso(atual)], FAIXAS_PADRAO, HOJE)[0]
  it('serve para perder e para ganhar peso', () => {
    expect(doPeso(80, 70, 75).porcentagem).toBe(50)
    expect(doPeso(50, 60, 55).porcentagem).toBe(50)
    expect(doPeso(80, 70, 82).porcentagem).toBe(0)
    expect(doPeso(80, 70, 69).porcentagem).toBe(100)
  })
  it('informa o prazo', () => {
    expect(doPeso(80, 70, 75, '2026-12-26').mensagem).toContain('Prazo: 1 dia.')
    expect(doPeso(80, 70, 75, '2026-12-24').mensagem).toContain('O prazo passou')
  })
  it('acompanha glicemia na faixa e registros da semana', () => {
    const lista = [glicemia(90), glicemia(150), glicemia(90, 'Jejum', '2026-10-01')]
    const p = calcularProgresso({ naFaixa: 80, registrosSemana: 4 }, lista, FAIXAS_PADRAO, HOJE)
    expect(p.map((x) => x.porcentagem)).toEqual([62, 50])
    expect(p[1].mensagem).toBe('Faltam 2 registros para a meta.')
  })
  it('funciona sem nenhum registro', () => {
    const p = calcularProgresso({ peso: { alvo: 70 }, naFaixa: 80, registrosSemana: 4 }, [], FAIXAS_PADRAO, HOJE)
    expect(p.map((x) => x.porcentagem)).toEqual([0, 0, 0])
  })
})

describe('cópia com metas', () => {
  const ler = (extra: object) => {
    const perfil = { id: 'p1', nome: 'Ana', ...extra } as Perfil
    return lerDados(JSON.stringify({ versao: 1, perfilAtualId: 'p1', perfis: [perfil], registros: [] }))?.perfis[0]
  }
  it('restaura metas e aceita cópias antigas, sem elas', () => {
    const extra = { faixas: FAIXAS_PADRAO, metas: { peso: { alvo: 70, inicial: 80, prazo: '2027-01-01' }, naFaixa: 80 } }
    expect(ler(extra)).toEqual({ id: 'p1', nome: 'Ana', ...extra })
    expect(ler({})).toEqual({ id: 'p1', nome: 'Ana' })
  })
  it('recusa metas inválidas', () => {
    expect(ler({ faixas: { minimo: '70' } })).toBeUndefined()
    expect(ler({ metas: { peso: { alvo: 70, prazo: 'amanhã' } } })).toBeUndefined()
    expect(ler({ metas: { naFaixa: 0 } })).toBeUndefined()
  })
})
