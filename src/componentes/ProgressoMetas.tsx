import type { Faixas, Metas, Registro } from '../tipos'
import { calcularProgresso } from '../lib/metas'
import { Alvo, Seta } from './Ilustracoes'

export function ProgressoMetas({ metas = {}, registros, faixas }: { metas?: Metas; registros: Registro[]; faixas: Faixas }) {
  const lista = calcularProgresso(metas, registros, faixas)
  return (
    <section className="metas">
      <div className="metas-quadro">
        <Alvo />
        <div className="metas-faixa vidro">
          <h3>Faixa-alvo da glicemia</h3>
          <dl>
            <div><dt>Jejum e antes da refeição</dt><dd>{faixas.minimo} a {faixas.maximoJejum} mg/dL</dd></div>
            <div><dt>Outros momentos</dt><dd>{faixas.minimo} a {faixas.maximoDepois} mg/dL</dd></div>
          </dl>
        </div>
      </div>
      <div className="metas-lista">
        <h2 className="titulo">Suas metas</h2>
        {lista.length === 0 && <p className="suave">Você ainda não definiu metas. Escolha um peso-alvo, uma porcentagem de glicemias na faixa ou um número de registros por semana.</p>}
        {lista.map((p) => (
          <section key={p.nome} className="meta">
            <div className="meta-topo"><h3>{p.nome}</h3><span>{p.situacao}</span></div>
            <div className="barra" role="progressbar" aria-label={p.nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.porcentagem}>
              <div style={{ width: `${p.porcentagem}%` }} />
            </div>
            <p className="suave">{p.mensagem}</p>
          </section>
        ))}
        <a className="botao principal" href="#metas">{lista.length === 0 ? 'Definir metas' : 'Ajustar metas'}<Seta /></a>
      </div>
    </section>
  )
}
