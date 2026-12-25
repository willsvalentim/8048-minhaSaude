import { useState } from 'react'
import type { PointerEvent } from 'react'
import type { Faixas, Momento, Registro } from '../tipos'
import { dataBR, numeroBR } from '../lib/formato'
import { MEDIDAS, montarGrafico, posicaoDaFaixa, textoDoValor } from '../lib/grafico'
import type { Medida } from '../lib/grafico'
import { maximoDoMomento } from '../lib/resumo'

interface Props {
  registros: Registro[]
  medida: Medida
  dias: number
  momento?: Momento
  /** Usada só no gráfico de glicemia. */
  faixas: Faixas
}

export function Grafico({ registros, medida, dias, momento = 'Jejum', faixas }: Props) {
  const [destaque, setDestaque] = useState<number | null>(null)
  const { nome, unidade, cor } = MEDIDAS[medida]
  const { inicio, pontos, marcas } = montarGrafico(registros, medida, dias, momento)
  const titulo = `${nome}${medida === 'glicemia' ? `: ${momento.toLowerCase()}` : ''} (${unidade})`
  // Sem o ponteiro sobre o gráfico, mostra o valor mais recente.
  const ponto = (destaque === null ? undefined : pontos[destaque]) ?? pontos.at(-1)

  if (!ponto) {
    return (
      <section className="cartao grafico">
        <h2>{titulo}</h2>
        <p className="suave">Nenhum registro nos últimos {dias} dias.</p>
      </section>
    )
  }

  function destacarMaisProximo(e: PointerEvent<HTMLDivElement>) {
    const area = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - area.left) / area.width) * 100
    let melhor = 0
    pontos.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(pontos[melhor].x - x)) melhor = i
    })
    setDestaque(melhor)
  }

  const maximo = maximoDoMomento(momento, faixas)
  const alvo = medida === 'glicemia' ? posicaoDaFaixa(marcas, faixas.minimo, maximo) : null
  const linha = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')
  return (
    <section className="cartao grafico">
      <h2>{titulo}</h2>
      <p className="suave">{dataBR(ponto.data)}: {textoDoValor(ponto.valor, medida)}</p>
      <div className="grafico-area" onPointerMove={destacarMaisProximo} onPointerDown={destacarMaisProximo} onPointerLeave={() => setDestaque(null)}>
        {alvo && <div className="grafico-faixa" style={{ top: `${alvo.topo}%`, height: `${alvo.altura}%` }} />}
        {marcas.map((m) => (
          <div key={m.valor} className="grafico-marca" style={{ top: `${m.y}%` }}><span>{numeroBR(m.valor)}</span></div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`${titulo}, últimos ${dias} dias, de ${textoDoValor(pontos[0].valor, medida)} a ${textoDoValor(pontos[pontos.length - 1].valor, medida)}. Os valores estão no Histórico.`}>
          <path d={linha} style={{ stroke: cor }} />
        </svg>
        <div className="grafico-ponto" style={{ left: `${ponto.x}%`, top: `${ponto.y}%`, background: cor }} />
      </div>
      <div className="grafico-datas"><span>{dataBR(inicio)}</span><span>Hoje</span></div>
      {medida === 'glicemia' && <p className="suave">Faixa-alvo: {faixas.minimo} a {maximo} mg/dL{alvo ? ' (área verde)' : ''}</p>}
    </section>
  )
}
