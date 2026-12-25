import { useState } from 'react'
import type { SubmitEvent } from 'react'
import type { Faixas, Metas } from '../tipos'
import { Campo } from '../componentes/Campo'
import { camposDasMetas, lerMetas } from '../lib/metas'
import type { CamposMetas } from '../lib/metas'

interface Props {
  faixas: Faixas
  metas?: Metas
  /** Vira o ponto de partida quando a pessoa define um novo peso-alvo. */
  pesoAtual?: number
  aoSalvar: (faixas: Faixas, metas: Metas) => void
}

export function TelaMetas({ faixas, metas, pesoAtual, aoSalvar }: Props) {
  const [campos, setCampos] = useState(() => camposDasMetas(faixas, metas))
  const [erro, setErro] = useState('')

  function mudar(campo: keyof CamposMetas) {
    return (valor: string) => {
      setCampos((atuais) => ({ ...atuais, [campo]: valor }))
      setErro('')
    }
  }

  function enviar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const resultado = lerMetas(campos, metas, pesoAtual)
    if (resultado.ok) aoSalvar(resultado.faixas, resultado.metas)
    else setErro(resultado.erro)
  }

  return (
    <>
      <h1>Metas e faixas-alvo</h1>
      <form className="cartao formulario" onSubmit={enviar} noValidate>
        <h2>Metas</h2>
        <p className="suave">Preencha só as metas que você quer acompanhar.</p>
        <div className="linha">
          <Campo rotulo="Peso-alvo (kg)" inputMode="decimal" value={campos.pesoAlvo} aoMudar={mudar('pesoAlvo')} />
          <Campo rotulo="Prazo do peso (opcional)" type="date" value={campos.prazo} aoMudar={mudar('prazo')} />
        </div>
        <div className="linha">
          <Campo rotulo="Glicemias na faixa (%)" inputMode="numeric" value={campos.naFaixa} aoMudar={mudar('naFaixa')} />
          <Campo rotulo="Registros por semana" inputMode="numeric" value={campos.registrosSemana} aoMudar={mudar('registrosSemana')} />
        </div>
        <h2>Faixa-alvo da glicemia (mg/dL)</h2>
        <p className="suave">Os valores iniciais são referências gerais. Use os que seu médico indicou.</p>
        <Campo rotulo="Mínimo" inputMode="numeric" value={campos.minimo} aoMudar={mudar('minimo')} />
        <Campo rotulo="Máximo em jejum e antes da refeição" inputMode="numeric" value={campos.maximoJejum} aoMudar={mudar('maximoJejum')} />
        <Campo rotulo="Máximo após a refeição, ao dormir e em outros momentos" inputMode="numeric" value={campos.maximoDepois} aoMudar={mudar('maximoDepois')} />
        {erro && <p role="alert" className="erro">{erro}</p>}
        <div className="acoes">
          <button type="submit" className="botao principal">Salvar metas</button>
        </div>
      </form>
    </>
  )
}
