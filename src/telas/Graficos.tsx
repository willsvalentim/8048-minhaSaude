import { useState } from 'react'
import { MOMENTOS } from '../tipos'
import type { Faixas, Momento, Registro } from '../tipos'
import { Selecao } from '../componentes/Campo'
import { Grafico } from '../componentes/Grafico'
import { Opcoes } from '../componentes/Opcoes'
import { MEDIDAS, diasDeTudo } from '../lib/grafico'
import type { Medida } from '../lib/grafico'
import { PERIODOS, TUDO } from '../lib/resumo'

const OPCOES_MEDIDA = (Object.keys(MEDIDAS) as Medida[]).map((valor) => ({ valor, nome: MEDIDAS[valor].nome }))

export function Graficos({ registros, faixas, medidaInicial = '' }: { registros: Registro[]; faixas: Faixas; medidaInicial?: string }) {
  const [medida, setMedida] = useState<Medida>(Object.hasOwn(MEDIDAS, medidaInicial) ? (medidaInicial as Medida) : 'glicemia')
  const [dias, setDias] = useState(30)
  const [momento, setMomento] = useState<Momento>('Jejum')

  return (
    <>
      <h1>Gráficos</h1>
      <Opcoes rotulo="Medida" opcoes={OPCOES_MEDIDA} atual={medida} aoEscolher={setMedida} />
      <div className="filtros">
        <Opcoes rotulo="Período" opcoes={PERIODOS} atual={dias} aoEscolher={setDias} />
        {medida === 'glicemia' && <Selecao rotulo="Momento da glicemia" valor={momento} opcoes={MOMENTOS} aoMudar={setMomento} />}
      </div>
      <Grafico registros={registros} medida={medida} dias={dias === TUDO ? diasDeTudo(registros, medida, momento) : dias} momento={momento} faixas={faixas} />
    </>
  )
}
