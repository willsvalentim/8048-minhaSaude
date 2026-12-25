interface Props<T extends string | number> {
  rotulo: string
  opcoes: readonly { valor: T; nome: string }[]
  atual: T
  aoEscolher: (valor: T) => void
}

/** Grupo de botões em que só um fica escolhido. */
export function Opcoes<T extends string | number>({ rotulo, opcoes, atual, aoEscolher }: Props<T>) {
  return (
    <div className="opcoes" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" className="opcao" aria-pressed={o.valor === atual} onClick={() => aoEscolher(o.valor)}>
          {o.nome}
        </button>
      ))}
    </div>
  )
}
