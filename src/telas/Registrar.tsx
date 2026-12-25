import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { MOMENTOS, NOMES_TIPO, ORIGENS } from '../tipos'
import type { Registro, TipoRegistro } from '../tipos'
import { Campo, Selecao } from '../componentes/Campo'
import { Opcoes } from '../componentes/Opcoes'
import { novoId } from '../lib/armazenamento'
import { camposDoRegistro, camposVazios, criarRegistro } from '../lib/formulario'
import type { Campos } from '../lib/formulario'

interface Props {
  perfilId: string
  /** Presente quando a pessoa está editando. */
  registro?: Registro
  aoSalvar: (registro: Registro) => void
  aoCancelar: () => void
}

const TIPOS = (Object.keys(NOMES_TIPO) as TipoRegistro[]).map((valor) => ({ valor, nome: NOMES_TIPO[valor] }))

export function Registrar({ perfilId, registro, aoSalvar, aoCancelar }: Props) {
  const [tipo, setTipo] = useState<TipoRegistro>(registro?.tipo ?? 'glicemia')
  const [campos, setCampos] = useState<Campos>(() => (registro ? camposDoRegistro(registro) : camposVazios()))
  // O mesmo id em todas as tentativas: se a resposta se perder, tentar de novo não duplica o registro.
  const [id] = useState(() => registro?.id ?? novoId())
  const [erro, setErro] = useState('')

  function mudar<K extends keyof Campos>(campo: K) {
    return (valor: Campos[K]) => {
      setCampos((atuais) => ({ ...atuais, [campo]: valor }))
      setErro('')
    }
  }

  function enviar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const resultado = criarRegistro(tipo, campos, id, perfilId)
    if (resultado.ok) aoSalvar(resultado.registro)
    else setErro(resultado.erro)
  }

  return (
    <>
      <h1>{registro ? 'Editar registro' : 'Novo registro'}</h1>
      {!registro && (
        <Opcoes rotulo="Tipo de registro" opcoes={TIPOS} atual={tipo} aoEscolher={(t) => { setTipo(t); setCampos(camposVazios()); setErro('') }} />
      )}
      <form className="cartao formulario" onSubmit={enviar} noValidate>
        {tipo === 'glicemia' && (
          <div className="linha">
            <Campo rotulo="Glicemia (mg/dL)" inputMode="numeric" value={campos.valor} aoMudar={mudar('valor')} />
            <Selecao rotulo="Momento" valor={campos.momento} opcoes={MOMENTOS} aoMudar={mudar('momento')} />
          </div>
        )}
        {tipo === 'peso' && <Campo rotulo="Peso (kg)" inputMode="decimal" value={campos.valor} aoMudar={mudar('valor')} />}
        {tipo === 'relogio' && (
          <>
            <p className="suave">Preencha só o que você tem.</p>
            <div className="linha">
              <Selecao rotulo="Relógio" valor={campos.origem} opcoes={ORIGENS} aoMudar={mudar('origem')} />
              <Campo rotulo="Passos" inputMode="numeric" value={campos.passos} aoMudar={mudar('passos')} />
            </div>
            <div className="linha">
              <Campo rotulo="Sono: horas" inputMode="numeric" value={campos.sonoHoras} aoMudar={mudar('sonoHoras')} />
              <Campo rotulo="Sono: minutos" inputMode="numeric" value={campos.sonoMinutos} aoMudar={mudar('sonoMinutos')} />
            </div>
            <Campo rotulo="Batimentos em repouso (bpm)" inputMode="numeric" value={campos.batimentos} aoMudar={mudar('batimentos')} />
          </>
        )}
        <div className="linha">
          <Campo rotulo="Data" type="date" value={campos.data} aoMudar={mudar('data')} />
          {tipo === 'glicemia' && <Campo rotulo="Hora" type="time" value={campos.hora} aoMudar={mudar('hora')} />}
        </div>
        <Campo rotulo="Observação (opcional)" maxLength={200} value={campos.observacao} aoMudar={mudar('observacao')} />
        {erro && <p role="alert" className="erro">{erro}</p>}
        <div className="acoes">
          <button type="submit" className="botao principal">Salvar registro</button>
          <button type="button" className="botao" onClick={aoCancelar}>Cancelar</button>
        </div>
      </form>
    </>
  )
}
