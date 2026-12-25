import type { ReactNode } from 'react'
import { BotaoTema } from './BotaoTema'
import { Coracao, Marca } from './Ilustracoes'

/** Moldura das telas sem menu: entrar, carregando e primeiro perfil. */
export function Abertura({ titulo, acao, children }: { titulo: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <main>
      <div className="com-arte">
        <div className="conteudo">
          <div className="cabecalho">
            <div className="marca"><Marca />Minha Saúde</div>
            <div className="acoes">{acao}<BotaoTema /></div>
          </div>
          <h1>{titulo}</h1>
          {children}
        </div>
        <div className="arco"><Coracao /></div>
      </div>
    </main>
  )
}
