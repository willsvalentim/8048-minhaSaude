import { useState } from 'react'
import { NOMES_TIPO } from '../tipos'
import type { Faixas, Registro, TipoRegistro } from '../tipos'
import { Opcoes } from '../componentes/Opcoes'
import { Situacao } from '../componentes/Situacao'
import { dataBR, descreverRegistro } from '../lib/formato'
import { PERIODOS, TUDO, noPeriodo } from '../lib/resumo'

type Filtro = 'todos' | TipoRegistro
const FILTROS: { valor: Filtro; nome: string }[] = [
  { valor: 'todos', nome: 'Todos' },
  ...(Object.keys(NOMES_TIPO) as TipoRegistro[]).map((valor) => ({ valor, nome: NOMES_TIPO[valor] })),
]
const POR_PAGINA = 20

interface Props {
  registros: Registro[]
  faixas: Faixas
  aoEditar: (id: string) => void
  aoExcluir: (id: string) => void
}

export function Historico({ registros, faixas, aoEditar, aoExcluir }: Props) {
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [dias, setDias] = useState<number>(TUDO)
  const [limite, setLimite] = useState(POR_PAGINA)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const lista = noPeriodo(registros, dias).filter((r) => filtro === 'todos' || r.tipo === filtro)

  return (
    <>
      <h1>Histórico</h1>
      <Opcoes rotulo="Filtrar por tipo" opcoes={FILTROS} atual={filtro} aoEscolher={(f) => { setFiltro(f); setLimite(POR_PAGINA); setConfirmando(null) }} />
      <Opcoes rotulo="Filtrar por período" opcoes={PERIODOS} atual={dias} aoEscolher={(d) => { setDias(d); setLimite(POR_PAGINA); setConfirmando(null) }} />
      {lista.length === 0 ? <p className="suave">Nenhum registro para mostrar.</p> : (
        <div className="tabela">
          <table>
            <thead><tr><th scope="col">Data</th><th scope="col">Tipo</th><th scope="col">Registro</th><th scope="col">Ações</th></tr></thead>
            <tbody>
              {lista.slice(0, limite).map((r) => {
                const nome = `${NOMES_TIPO[r.tipo]} de ${dataBR(r.data)}`
                return (
                  <tr key={r.id}>
                    <td>{dataBR(r.data)}{r.tipo === 'glicemia' && ` ${r.hora}`}</td>
                    <td>{NOMES_TIPO[r.tipo]}</td>
                    <td>{descreverRegistro(r)}{r.tipo === 'glicemia' && <Situacao registro={r} faixas={faixas} />}{r.observacao && <div className="suave">{r.observacao}</div>}</td>
                    <td>
                      <div className="acoes">
                        {confirmando === r.id ? (
                          <>
                            <button type="button" className="botao perigo cheio" autoFocus onClick={() => aoExcluir(r.id)}>Confirmar</button>
                            <button type="button" className="botao" onClick={() => setConfirmando(null)}>Manter</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="botao" aria-label={`Editar ${nome}`} onClick={() => aoEditar(r.id)}>Editar</button>
                            <button type="button" className="botao perigo" aria-label={`Excluir ${nome}`} onClick={() => setConfirmando(r.id)}>Excluir</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {lista.length > limite && <button type="button" className="botao" onClick={() => setLimite(limite + POR_PAGINA)}>Mostrar mais registros</button>}
    </>
  )
}
