import { useId } from 'react'
import type { ComponentProps } from 'react'

interface PropsCampo extends Omit<ComponentProps<'input'>, 'onChange'> {
  rotulo: string
  aoMudar: (valor: string) => void
}

export function Campo({ rotulo, aoMudar, ...resto }: PropsCampo) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type="text" autoComplete="off" {...resto} onChange={(e) => aoMudar(e.target.value)} />
    </div>
  )
}

interface PropsSelecao<T extends string> {
  rotulo: string
  valor: T
  opcoes: readonly T[]
  aoMudar: (valor: T) => void
}

export function Selecao<T extends string>({ rotulo, valor, opcoes, aoMudar }: PropsSelecao<T>) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(e) => aoMudar(e.target.value as T)}>
        {opcoes.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  )
}
