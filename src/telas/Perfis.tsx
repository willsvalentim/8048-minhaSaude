import { useState } from 'react'
import type { SubmitEvent } from 'react'
import type { Dados } from '../tipos'
import { Campo } from '../componentes/Campo'

interface Props {
  dados: Dados
  email: string
  /** Devolvem false se não deu para salvar. */
  aoCriar: (nome: string) => Promise<boolean>
  aoRenomear: (id: string, nome: string) => Promise<boolean>
  aoExcluir: (id: string) => void
  aoUsar: (id: string) => void
}

export function FormularioPerfil({ rotulo, botao, inicial = '', aoSalvar }: { rotulo: string; botao: string; inicial?: string; aoSalvar: (nome: string) => Promise<boolean> }) {
  const [nome, setNome] = useState(inicial)
  const [erro, setErro] = useState('')

  async function enviar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!nome.trim()) return setErro('Digite um nome.')
    if (await aoSalvar(nome.trim())) setNome('')
  }

  return (
    <form className="cartao perfil" onSubmit={enviar} noValidate>
      <Campo rotulo={rotulo} maxLength={30} value={nome} aoMudar={(v) => { setNome(v); setErro('') }} />
      <button type="submit" className="botao principal">{botao}</button>
      {erro && <p role="alert" className="erro">{erro}</p>}
    </form>
  )
}

export function Perfis({ dados, email, aoCriar, aoRenomear, aoExcluir, aoUsar }: Props) {
  const [renomeando, setRenomeando] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState<string | null>(null)

  return (
    <>
      <h1>Perfis</h1>
      <p className="suave texto">Você entrou como {email}. Cada perfil tem os próprios registros, e quem entra nesta conta consegue abrir todos.</p>
      <div className="lista-perfis">
        {dados.perfis.map((p) => {
          if (renomeando === p.id) {
            return <FormularioPerfil key={p.id} rotulo={`Novo nome para ${p.nome}`} botao="Salvar nome" inicial={p.nome} aoSalvar={async (nome) => { const salvou = await aoRenomear(p.id, nome); if (salvou) setRenomeando(null); return salvou }} />
          }
          const total = dados.registros.filter((r) => r.perfilId === p.id).length
          return (
            <section key={p.id} className="cartao perfil">
              <div>
                <h2>{p.nome}</h2>
                <p className="suave">{p.id === dados.perfilAtualId && 'Em uso · '}{total} {total === 1 ? 'registro' : 'registros'}</p>
              </div>
              {confirmando === p.id ? (
                <div className="acoes">
                  <span>Excluir o perfil e os registros?</span>
                  <button type="button" className="botao perigo cheio" autoFocus onClick={() => aoExcluir(p.id)}>Confirmar</button>
                  <button type="button" className="botao" onClick={() => setConfirmando(null)}>Manter</button>
                </div>
              ) : (
                <div className="acoes">
                  {p.id !== dados.perfilAtualId && <button type="button" className="botao" aria-label={`Usar ${p.nome}`} onClick={() => aoUsar(p.id)}>Usar</button>}
                  <button type="button" className="botao" aria-label={`Renomear ${p.nome}`} onClick={() => setRenomeando(p.id)}>Renomear</button>
                  {dados.perfis.length > 1 && <button type="button" className="botao perigo" aria-label={`Excluir ${p.nome}`} onClick={() => setConfirmando(p.id)}>Excluir</button>}
                </div>
              )}
            </section>
          )
        })}
        <FormularioPerfil rotulo="Nome do novo perfil" botao="Criar perfil" aoSalvar={aoCriar} />
      </div>
    </>
  )
}
