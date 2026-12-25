import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Faixas, Perfil, Registro, RegistroGlicemia, RegistroPeso, RegistroRelogio } from '../tipos'
import { Grafico } from '../componentes/Grafico'
import { Balanca, Coracao, Gota, Relogio, Seta } from '../componentes/Ilustracoes'
import { Opcoes } from '../componentes/Opcoes'
import { ProgressoMetas } from '../componentes/ProgressoMetas'
import { Situacao } from '../componentes/Situacao'
import { dataBR, duracao, numeroBR } from '../lib/formato'
import type { Medida } from '../lib/grafico'
import { PERIODOS, noPeriodo, resumirGlicemia, resumirPeso } from '../lib/resumo'

interface Props {
  perfil: Perfil
  /** Registros do perfil, do mais recente para o mais antigo. */
  registros: Registro[]
  faixas: Faixas
  aoRegistrar: () => void
}

function comparar(atual: number, anterior: number | undefined, unidade: string, casas: number): string {
  if (anterior === undefined) return 'Primeiro registro'
  const diferenca = Math.round((atual - anterior) * 10) / 10
  if (diferenca === 0) return 'Igual ao registro anterior'
  return `${numeroBR(Math.abs(diferenca), casas)} ${unidade} a ${diferenca > 0 ? 'mais' : 'menos'} que o registro anterior`
}

interface PropsCartao {
  titulo: string
  desenho: ReactNode
  /** Medida que a seta abre em Gráficos. Sem ela, ainda não há registro. */
  medida?: Medida
  escuro?: boolean
  children?: ReactNode
}

function CartaoMedida({ titulo, desenho, medida, escuro = false, children }: PropsCartao) {
  return (
    <section className={`cartao medida${escuro ? ' escuro' : ''}`}>
      <div className="medida-topo">
        {desenho}
        <a
          className="seta"
          href={medida ? `#graficos/${medida}` : '#registrar'}
          aria-label={medida ? `Ver gráfico: ${titulo}` : `Novo registro: ${titulo}`}
        >
          <Seta />
        </a>
      </div>
      <h2>{titulo}</h2>
      {children ?? <p className="suave">Nenhum registro ainda.</p>}
    </section>
  )
}

function CartaoGlicemia({ lista, faixas }: { lista: RegistroGlicemia[]; faixas: Faixas }) {
  const ultimo = lista.at(0)
  if (!ultimo) return <CartaoMedida titulo="Glicemia" desenho={<Gota />} />
  // Só compara medições feitas no mesmo momento do dia.
  const anterior = lista.slice(1).find((r) => r.momento === ultimo.momento)
  return (
    <CartaoMedida titulo="Glicemia" desenho={<Gota />} medida="glicemia">
      <p className="valor"><strong>{numeroBR(ultimo.valor)}</strong> mg/dL</p>
      <Situacao registro={ultimo} faixas={faixas} mostrarDentro />
      <p>{ultimo.momento}, {dataBR(ultimo.data)} às {ultimo.hora}</p>
      <p className="suave">{comparar(ultimo.valor, anterior?.valor, 'mg/dL', 0)} ({ultimo.momento.toLowerCase()})</p>
    </CartaoMedida>
  )
}

function CartaoPeso({ lista }: { lista: RegistroPeso[] }) {
  const ultimo = lista.at(0)
  if (!ultimo) return <CartaoMedida titulo="Peso" desenho={<Balanca />} />
  return (
    <CartaoMedida titulo="Peso" desenho={<Balanca />} medida="peso">
      <p className="valor"><strong>{numeroBR(ultimo.valor, 1)}</strong> kg</p>
      <p>{dataBR(ultimo.data)}</p>
      <p className="suave">{comparar(ultimo.valor, lista.at(1)?.valor, 'kg', 1)}</p>
    </CartaoMedida>
  )
}

function CartaoRelogio({ ultimo }: { ultimo?: RegistroRelogio }) {
  if (!ultimo) return <CartaoMedida titulo="Relógio" desenho={<Relogio />} escuro />
  const medida = ultimo.passos !== undefined ? 'passos' : ultimo.sonoMinutos !== undefined ? 'sono' : 'batimentos'
  return (
    <CartaoMedida titulo={ultimo.origem === 'Outro' ? 'Relógio' : `Relógio ${ultimo.origem}`} desenho={<Relogio />} medida={medida} escuro>
      {ultimo.passos !== undefined && <p className="valor"><strong>{numeroBR(ultimo.passos)}</strong> passos</p>}
      <p>{dataBR(ultimo.data)}</p>
      {ultimo.sonoMinutos !== undefined && <p>Sono: {duracao(ultimo.sonoMinutos)}</p>}
      {ultimo.batimentos !== undefined && <p>Batimentos em repouso: {ultimo.batimentos} bpm</p>}
    </CartaoMedida>
  )
}

/** Anel com a porcentagem de glicemias dentro da faixa nos últimos 30 dias. */
function AnelNaFaixa({ registros, faixas }: { registros: Registro[]; faixas: Faixas }) {
  const glicemia = resumirGlicemia(noPeriodo(registros, 30), faixas)
  const porcentagem = glicemia?.naFaixa ?? 0
  return (
    <div className="anel">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="anel-cor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0a4a94" />
            <stop offset="0.6" stopColor="#1fa7b5" />
            <stop offset="1" stopColor="#5df08a" />
          </linearGradient>
        </defs>
        <circle className="anel-trilho" cx="100" cy="100" r="84" />
        {porcentagem > 0 && (
          <circle className="anel-valor" cx="100" cy="100" r="84" pathLength="100" strokeDasharray={`${porcentagem} 100`} stroke="url(#anel-cor)" />
        )}
      </svg>
      <p>
        <strong>{glicemia ? `${porcentagem}%` : '--'}</strong>
        <span>{glicemia ? 'das glicemias na faixa-alvo em 30 dias' : 'Sem glicemia nos últimos 30 dias'}</span>
      </p>
    </div>
  )
}

function Abertura({ perfil, registros, faixas, aoRegistrar }: Props) {
  const batimentos = registros.find((r) => r.tipo === 'relogio' && r.batimentos !== undefined) as RegistroRelogio | undefined
  const ultimo = registros.at(0)
  return (
    <section className="abertura">
      <div className="abertura-texto">
        {ultimo && <p className="selo vidro">Último registro: {dataBR(ultimo.data)}</p>}
        <h1 className={perfil.nome.length > 12 ? 'longo' : undefined}>Olá, <span>{perfil.nome}</span></h1>
        <p className="suave">
          {ultimo
            ? <>Veja como estão sua <b>glicemia</b>, seu <b>peso</b> e os dados do <b>relógio</b>.</>
            : 'Comece pela glicemia, pelo peso ou pelos dados do relógio. O painel se completa a cada registro.'}
        </p>
        <button type="button" className="botao principal grande" onClick={aoRegistrar}>Novo registro<Seta /></button>
      </div>
      <div className="arco">
        <Coracao />
        {batimentos && <p className="etiqueta vidro"><strong>{batimentos.batimentos} bpm</strong> em repouso, {dataBR(batimentos.data)}</p>}
      </div>
      <div className="arco claro">
        <AnelNaFaixa registros={registros} faixas={faixas} />
        <p className="etiqueta vidro"><strong>{registros.length}</strong> {registros.length === 1 ? 'registro' : 'registros'} no total</p>
      </div>
    </section>
  )
}

function Numero({ nome, valor, unidade, detalhe }: { nome: string; valor: string; unidade?: string; detalhe: string }) {
  return (
    <div>
      <dt>{nome}</dt>
      <dd className="numero">{valor}{unidade && <small> {unidade}</small>}</dd>
      <dd className="suave">{detalhe}</dd>
    </div>
  )
}

function Resumo({ registros, faixas }: { registros: Registro[]; faixas: Faixas }) {
  const [dias, setDias] = useState(30)
  const lista = noPeriodo(registros, dias)
  const glicemia = resumirGlicemia(lista, faixas)
  const peso = resumirPeso(lista)

  return (
    <section className="resumo">
      <div className="cabecalho">
        <h2 className="titulo">Resumo do período</h2>
        <Opcoes rotulo="Período do resumo" opcoes={PERIODOS} atual={dias} aoEscolher={setDias} />
      </div>
      {!glicemia && !peso && <p className="suave">Nenhuma glicemia ou peso neste período.</p>}
      {(glicemia || peso) && (
        <dl>
          {glicemia && (
            <>
              <Numero nome="Glicemia média" valor={numeroBR(glicemia.media)} unidade="mg/dL" detalhe={`De ${glicemia.menor} a ${glicemia.maior} mg/dL`} />
              <Numero nome="Glicemias na faixa" valor={`${glicemia.naFaixa}%`} detalhe={`De ${glicemia.total}: ${glicemia.abaixo} abaixo, ${glicemia.acima} acima`} />
            </>
          )}
          {peso && (
            <>
              <Numero nome="Peso médio" valor={numeroBR(peso.media, 1)} unidade="kg" detalhe={`De ${numeroBR(peso.menor, 1)} a ${numeroBR(peso.maior, 1)} kg`} />
              {peso.variacao === null
                ? <Numero nome="Variação do peso" valor="--" detalhe="Precisa de 2 registros" />
                : <Numero nome="Variação do peso" valor={`${peso.variacao > 0 ? '+' : ''}${numeroBR(peso.variacao, 1)}`} unidade="kg" detalhe="Do primeiro ao último registro" />}
            </>
          )}
        </dl>
      )}
    </section>
  )
}

export function Painel(props: Props) {
  const { perfil, registros, faixas } = props
  const glicemias = registros.filter((r) => r.tipo === 'glicemia')
  const pesos = registros.filter((r) => r.tipo === 'peso')
  const relogio = registros.find((r) => r.tipo === 'relogio')

  return (
    <>
      <Abertura {...props} />
      <div className="cartoes">
        <CartaoGlicemia lista={glicemias} faixas={faixas} />
        <CartaoPeso lista={pesos} />
        <CartaoRelogio ultimo={relogio} />
      </div>
      {registros.length > 0 && (
        <>
          <ProgressoMetas metas={perfil.metas} registros={registros} faixas={faixas} />
          <Resumo registros={registros} faixas={faixas} />
          <div className="graficos">
            {glicemias.length > 0 && <Grafico registros={registros} medida="glicemia" dias={30} momento={glicemias[0].momento} faixas={faixas} />}
            {pesos.length > 0 && <Grafico registros={registros} medida="peso" dias={30} faixas={faixas} />}
          </div>
        </>
      )}
    </>
  )
}
