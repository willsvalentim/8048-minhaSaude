import { useState } from 'react'

/** A mesma chave é lida no index.html, que aplica o tema ao abrir a página. */
const CHAVE_TEMA = 'minha-saude-tema'

export function BotaoTema() {
  const [tema, setTema] = useState(document.documentElement.dataset.tema)
  const outro = tema === 'escuro' ? 'claro' : 'escuro'

  function trocar() {
    document.documentElement.dataset.tema = outro
    setTema(outro)
    try {
      localStorage.setItem(CHAVE_TEMA, outro)
    } catch {
      // Sem armazenamento, o tema vale só até fechar a página.
    }
  }

  const rotulo = `Usar tema ${outro}`
  return (
    <button type="button" className="botao-tema" aria-label={rotulo} title={rotulo} onClick={trocar}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {outro === 'escuro'
          ? <path d="M20 14.500A8 8 0 0 1 9.500 4A8 8 0 1 0 20 14.500Z" />
          : <path d="M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M19 5l-1.400 1.400M6.400 17.600L5 19" />}
      </svg>
    </button>
  )
}
