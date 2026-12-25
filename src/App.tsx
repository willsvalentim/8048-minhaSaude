import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Dados } from './tipos'
import type { Session } from '@supabase/supabase-js'
import { useDados } from './useDados'
import { Abertura } from './componentes/Abertura'
import { BotaoTema } from './componentes/BotaoTema'
import { DadosLocais } from './componentes/DadosLocais'
import { Alvo, Coracao, Gota, Marca, Seta } from './componentes/Ilustracoes'
import { maisRecentePrimeiro } from './lib/formato'
import { FAIXAS_PADRAO } from './lib/resumo'
import { erroConfiguracao, supabase } from './lib/supabase'
import { Copia, ImportarArquivo } from './telas/Copia'
import { Entrar } from './telas/Entrar'
import { Graficos } from './telas/Graficos'
import { Historico } from './telas/Historico'
import { TelaMetas } from './telas/Metas'
import { Painel } from './telas/Painel'
import { FormularioPerfil, Perfis } from './telas/Perfis'
import { Registrar } from './telas/Registrar'

const TELAS = {
  painel: 'Painel',
  registrar: 'Novo registro',
  graficos: 'Gráficos',
  historico: 'Histórico',
  metas: 'Metas',
  perfis: 'Perfis',
  copia: 'Cópia',
} as const
type Tela = keyof typeof TELAS

/** Telas de formulário mostram uma ilustração ao lado. */
const ARTES: Partial<Record<Tela, ReactNode>> = { registrar: <Gota />, metas: <Alvo />, perfis: <Coracao /> }

/** O endereço guarda a tela (#historico), o registro em edição (#registrar/id) e a medida do gráfico (#graficos/peso). */
function lerEndereco(): { tela: Tela; id?: string } {
  const [tela, id] = window.location.hash.slice(1).split('/')
  return Object.hasOwn(TELAS, tela) ? { tela: tela as Tela, id } : { tela: 'painel' }
}

/** Decide entre a tela de entrar e o app, conforme a sessão. */
export default function App() {
  const [sessao, setSessao] = useState<Session | null>()

  // O Supabase avisa a sessão guardada ao abrir e, depois, cada entrada ou saída.
  useEffect(() => {
    if (erroConfiguracao) return
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => setSessao(nova))
    return () => data.subscription.unsubscribe()
  }, [])

  if (erroConfiguracao) return <Abertura titulo="Falta configurar"><p role="alert" className="aviso erro">{erroConfiguracao}</p></Abertura>
  if (sessao === undefined) return <Abertura titulo="Carregando"><p role="status">Abrindo sua conta…</p></Abertura>
  if (sessao === null) return <Entrar />
  // A key descarta tudo da memória quando a conta muda.
  return <AppDaConta key={sessao.user.id} email={sessao.user.email ?? ''} />
}

function AppDaConta({ email }: { email: string }) {
  const { dados, erroCarga, aviso, salvando, recarregar, ...acoes } = useDados()
  const [{ tela, id }, setEndereco] = useState(lerEndereco)
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    const aoMudar = () => {
      setEndereco(lerEndereco())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  function ir(destino: Tela, texto = '') {
    window.location.hash = destino
    setEndereco(lerEndereco()) // troca a tela junto com a mensagem
    setMensagem(texto)
  }

  async function sair() {
    // Encerra só neste aparelho.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) setMensagem('Não foi possível sair. Confira a internet e tente de novo.')
  }
  const botaoSair = <button type="button" className="botao" onClick={sair}>Sair</button>

  if (!dados) {
    return (
      <Abertura titulo={erroCarga ? 'Não deu para abrir' : 'Carregando'} acao={botaoSair}>
        {erroCarga
          ? <><p role="alert" className="aviso erro">{erroCarga}</p><div className="acoes"><button type="button" className="botao principal" onClick={recarregar}>Tentar de novo</button></div></>
          : <p role="status">Buscando seus registros…</p>}
      </Abertura>
    )
  }

  const enviarLocais = async (locais: Dados) => { if (await acoes.acrescentar(locais)) ir('painel', 'Dados enviados para a sua conta.') }
  const perfil = dados.perfis.find((p) => p.id === dados.perfilAtualId)
  const avisos = (
    <>
      {aviso && <p role="alert" className="aviso erro">{aviso}</p>}
      {mensagem && !aviso && <p role="status" className="aviso">{mensagem}</p>}
      {salvando && <p role="status" className="aviso salvando">Salvando…</p>}
    </>
  )

  if (!perfil) {
    return (
      <Abertura titulo="Sua saúde, dia a dia" acao={botaoSair}>
        {avisos}
        <p>Você entrou como {email}. Para começar, crie um perfil.</p>
        <FormularioPerfil rotulo="Seu nome" botao="Começar" aoSalvar={async (nome) => { const salvou = await acoes.criarPerfil(nome); if (salvou) ir('painel'); return salvou }} />
        <DadosLocais aoEnviar={enviarLocais} />
        <ImportarArquivo temDados={false} aoImportar={async (novos) => { if (await acoes.substituirTudo(novos)) ir('painel', 'Cópia restaurada.') }} />
      </Abertura>
    )
  }

  const faixas = perfil.faixas ?? FAIXAS_PADRAO
  // No mesmo dia, o último digitado aparece primeiro: por isso o reverse() antes do sort().
  const registros = dados.registros.filter((r) => r.perfilId === perfil.id).reverse().sort(maisRecentePrimeiro)
  const emEdicao = id ? registros.find((r) => r.id === id) : undefined

  return (
    <div className="app">
      <header className="menu">
        <div className="marca"><Marca />Minha Saúde</div>
        <nav aria-label="Principal">
          {(Object.keys(TELAS) as Tela[]).filter((t) => t !== 'registrar').map((t) => (
            <a key={t} href={`#${t}`} aria-current={t === tela ? 'page' : undefined} onClick={() => setMensagem('')}>{TELAS[t]}</a>
          ))}
        </nav>
        <div className="menu-acoes">
          <label className="oculto" htmlFor="perfil-em-uso">Perfil em uso</label>
          <select id="perfil-em-uso" value={perfil.id} onChange={(e) => { acoes.usarPerfil(e.target.value); ir(tela === 'registrar' ? 'painel' : tela) }}>
            {dados.perfis.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
          <BotaoTema />
          {botaoSair}
          <a className="novo" href="#registrar" aria-current={tela === 'registrar' ? 'page' : undefined} onClick={() => setMensagem('')}>{TELAS.registrar}<Seta /></a>
        </div>
      </header>
      <main>
        <div className={ARTES[tela] ? 'com-arte' : undefined}>
          <div className="conteudo">
            {avisos}
            {tela === 'painel' && <Painel perfil={perfil} registros={registros} faixas={faixas} aoRegistrar={() => ir('registrar')} />}
            {tela === 'registrar' && (
              <Registrar
                key={emEdicao?.id ?? 'novo'}
                perfilId={perfil.id}
                registro={emEdicao}
                aoSalvar={async (r) => { if (await acoes.salvarRegistro(r)) ir(emEdicao ? 'historico' : 'painel', emEdicao ? 'Registro atualizado.' : 'Registro salvo.') }}
                aoCancelar={() => ir(emEdicao ? 'historico' : 'painel')}
              />
            )}
            {tela === 'graficos' && <Graficos key={id} registros={registros} faixas={faixas} medidaInicial={id} />}
            {tela === 'historico' && (
              <Historico
                key={perfil.id}
                registros={registros}
                faixas={faixas}
                aoEditar={(registroId) => { window.location.hash = `registrar/${registroId}`; setMensagem('') }}
                aoExcluir={async (registroId) => { if (await acoes.excluirRegistro(registroId)) setMensagem('Registro excluído.') }}
              />
            )}
            {tela === 'metas' && (
              <TelaMetas
                key={perfil.id}
                faixas={faixas}
                metas={perfil.metas}
                pesoAtual={registros.find((r) => r.tipo === 'peso')?.valor}
                aoSalvar={async (novasFaixas, metas) => { if (await acoes.salvarMetas(perfil.id, novasFaixas, metas)) ir('painel', 'Metas e faixas salvas.') }}
              />
            )}
            {tela === 'perfis' && (
              <Perfis
                dados={dados}
                email={email}
                aoCriar={async (nome) => { const salvou = await acoes.criarPerfil(nome); if (salvou) setMensagem(`Perfil criado e em uso: ${nome}.`); return salvou }}
                aoRenomear={async (perfilId, nome) => { const salvou = await acoes.renomearPerfil(perfilId, nome); if (salvou) setMensagem('Perfil renomeado.'); return salvou }}
                aoExcluir={async (perfilId) => { if (await acoes.excluirPerfil(perfilId)) setMensagem('Perfil excluído.') }}
                aoUsar={(perfilId) => { acoes.usarPerfil(perfilId); ir('painel') }}
              />
            )}
            {tela === 'copia' && <Copia dados={dados} aoEnviarLocais={enviarLocais} aoImportar={async (novos) => { if (await acoes.substituirTudo(novos)) ir('painel', 'Cópia restaurada.') }} />}
          </div>
          {ARTES[tela] && <div className="arco">{ARTES[tela]}</div>}
        </div>
      </main>
    </div>
  )
}
