import { useId, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Dados } from '../tipos'
import { DadosLocais } from '../componentes/DadosLocais'
import { lerDados } from '../lib/armazenamento'
import { dataISO } from '../lib/formato'

export function ImportarArquivo({ temDados, aoImportar }: { temDados: boolean; aoImportar: (dados: Dados) => void }) {
  const id = useId()
  const [erro, setErro] = useState('')
  const [lido, setLido] = useState<Dados | null>(null)

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const campo = e.target
    const arquivo = campo.files?.[0]
    if (!arquivo) return
    setErro('')
    setLido(null)
    const dados = lerDados(await arquivo.text().catch(() => ''))
    campo.value = '' // permite escolher o mesmo arquivo de novo
    if (!dados || dados.perfis.length === 0) return setErro('Este arquivo não é uma cópia válida do Minha Saúde.')
    if (temDados) setLido(dados)
    else aoImportar(dados)
  }

  return (
    <section className="cartao">
      <h2>Importar</h2>
      <p className="suave">Restaura os perfis e registros de um arquivo exportado.</p>
      <div className="campo">
        <label htmlFor={id}>Arquivo de cópia (.json)</label>
        <input id={id} type="file" accept=".json,application/json" onChange={escolher} />
      </div>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {lido && (
        <>
          <p role="alert">O arquivo tem {lido.perfis.length} perfil(is) e {lido.registros.length} registro(s). Importar substitui tudo o que está na sua conta agora.</p>
          <div className="acoes">
            <button type="button" className="botao perigo cheio" onClick={() => aoImportar(lido)}>Substituir tudo</button>
            <button type="button" className="botao" onClick={() => setLido(null)}>Cancelar</button>
          </div>
        </>
      )}
    </section>
  )
}

export function Copia({ dados, aoImportar, aoEnviarLocais }: { dados: Dados; aoImportar: (dados: Dados) => void; aoEnviarLocais: (dados: Dados) => void }) {
  function exportar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `minha-saude-${dataISO(new Date())}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <h1>Cópia de segurança</h1>
      <p className="suave texto">Os registros ficam na sua conta, em um banco de dados no Supabase. Um arquivo de cópia permite recuperar o que for apagado por engano.</p>
      <div className="cartoes">
        <section className="cartao">
          <h2>Exportar</h2>
          <p className="suave">Salva todos os perfis e registros em um arquivo. Ele não tem senha, então guarde em um lugar seguro.</p>
          <button type="button" className="botao principal" onClick={exportar}>Exportar arquivo</button>
        </section>
        <ImportarArquivo temDados aoImportar={aoImportar} />
        <DadosLocais aoEnviar={aoEnviarLocais} />
      </div>
    </>
  )
}
