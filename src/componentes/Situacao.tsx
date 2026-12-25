import type { Faixas, RegistroGlicemia } from '../tipos'
import { situacaoDaGlicemia } from '../lib/resumo'

const TEXTOS = { abaixo: 'Abaixo da faixa-alvo', dentro: 'Dentro da faixa-alvo', acima: 'Acima da faixa-alvo' }

/** Diz em texto, e não só pela cor, se a glicemia está fora da faixa. */
export function Situacao({ registro, faixas, mostrarDentro = false }: { registro: RegistroGlicemia; faixas: Faixas; mostrarDentro?: boolean }) {
  const situacao = situacaoDaGlicemia(registro, faixas)
  if (situacao === 'dentro' && !mostrarDentro) return null
  return <div className={situacao === 'dentro' ? undefined : 'fora'}>{TEXTOS[situacao]}</div>
}
