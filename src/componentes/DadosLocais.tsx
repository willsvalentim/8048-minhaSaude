import { useState } from 'react'
import type { Dados } from '../tipos'
import { apagarDadosLocais, lerDadosLocais } from '../lib/armazenamento'

/** Oferece levar para a conta o que foi salvo neste navegador antes de o app ter contas. */
export function DadosLocais({ aoEnviar }: { aoEnviar: (dados: Dados) => void }) {
  const [locais, setLocais] = useState(lerDadosLocais)
  const [confirmando, setConfirmando] = useState(false)
  if (!locais) return null

  return (
    <section className="cartao">
      <h2>Dados antigos deste navegador</h2>
      <p className="suave">
        Há {locais.perfis.length} perfil(is) e {locais.registros.length} registro(s) guardados aqui, fora da sua conta.
        Enviar não apaga nada: só acrescenta o que falta na conta.
      </p>
      {confirmando ? (
        <div className="acoes">
          <span>Apagar do navegador? O que não foi enviado se perde.</span>
          <button type="button" className="botao perigo cheio" autoFocus onClick={() => { apagarDadosLocais(); setLocais(null) }}>Confirmar</button>
          <button type="button" className="botao" onClick={() => setConfirmando(false)}>Manter</button>
        </div>
      ) : (
        <div className="acoes">
          <button type="button" className="botao principal" onClick={() => aoEnviar(locais)}>Enviar para a conta</button>
          <button type="button" className="botao perigo" onClick={() => setConfirmando(true)}>Apagar do navegador</button>
        </div>
      )}
    </section>
  )
}
