import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dados, Faixas, Metas, Perfil, Registro } from './tipos'
import { guardarPerfilEmUso, lerPerfilEmUso, novoId } from './lib/armazenamento'
import * as nuvem from './lib/nuvem'
import type { Conteudo } from './lib/nuvem'

const juntar = <T extends { id: string }>(atuais: T[], novos: T[]) =>
  [...atuais, ...novos.filter((n) => !atuais.some((a) => a.id === n.id))]

/** Busca os dados da conta e grava cada mudança no banco. A tela só muda depois que o banco confirma. */
export function useDados() {
  const [conteudo, setConteudo] = useState<Conteudo | null>(null)
  const [perfilEscolhido, setPerfilEscolhido] = useState(lerPerfilEmUso)
  const [erroCarga, setErroCarga] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ocupado = useRef(false)
  const versao = useRef(0) // muda a cada busca ou gravação, para descartar respostas atrasadas

  const recarregar = useCallback(async () => {
    if (ocupado.current) return
    const minha = ++versao.current
    try {
      const novo = await nuvem.buscarTudo()
      if (minha !== versao.current) return
      setConteudo(novo)
      setErroCarga('')
    } catch (erro) {
      if (minha === versao.current) setErroCarga(nuvem.explicarErro(erro))
    }
  }, [])

  // Ao voltar para esta aba, traz o que mudou em outra aba ou aparelho.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- o estado só muda depois da resposta do servidor
    void recarregar()
    const aoVoltar = () => { if (document.visibilityState === 'visible') void recarregar() }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [recarregar])

  /** Uma gravação por vez: um segundo clique durante o envio é ignorado. */
  async function gravar(acao: () => Promise<void>, mudar: (atual: Conteudo) => Conteudo): Promise<boolean> {
    if (ocupado.current) return false
    ocupado.current = true
    versao.current++
    setSalvando(true)
    try {
      await acao()
      setConteudo((atual) => atual && mudar(atual))
      setAviso('')
      return true
    } catch (erro) {
      setAviso(`Não foi possível salvar. ${nuvem.explicarErro(erro)}`)
      return false
    } finally {
      ocupado.current = false
      setSalvando(false)
    }
  }

  function usarPerfil(id: string | null) {
    setPerfilEscolhido(id)
    guardarPerfilEmUso(id)
  }

  const alterarPerfil = (id: string, mudancas: Partial<Omit<Perfil, 'id'>>) =>
    gravar(() => nuvem.alterarPerfil(id, mudancas), (c) => ({ ...c, perfis: c.perfis.map((p) => (p.id === id ? { ...p, ...mudancas } : p)) }))

  const perfis = conteudo?.perfis ?? []
  const emUso = perfis.find((p) => p.id === perfilEscolhido) ?? perfis[0]
  const dados: Dados | null = conteudo && { versao: 1, ...conteudo, perfilAtualId: emUso?.id ?? null }

  return {
    /** Null enquanto a primeira busca não termina. */
    dados,
    erroCarga,
    aviso,
    salvando,
    recarregar,
    usarPerfil,
    salvarRegistro: (registro: Registro) =>
      gravar(() => nuvem.gravarRegistro(registro), (c) => ({
        ...c,
        registros: c.registros.some((r) => r.id === registro.id)
          ? c.registros.map((r) => (r.id === registro.id ? registro : r))
          : [...c.registros, registro],
      })),
    excluirRegistro: (id: string) =>
      gravar(() => nuvem.apagarRegistro(id), (c) => ({ ...c, registros: c.registros.filter((r) => r.id !== id) })),
    async criarPerfil(nome: string) {
      const perfil = { id: novoId(), nome }
      const salvou = await gravar(() => nuvem.inserirPerfil(perfil), (c) => ({ ...c, perfis: [...c.perfis, perfil] }))
      if (salvou) usarPerfil(perfil.id)
      return salvou
    },
    renomearPerfil: (id: string, nome: string) => alterarPerfil(id, { nome }),
    salvarMetas: (id: string, faixas: Faixas, metas: Metas) => alterarPerfil(id, { faixas, metas }),
    excluirPerfil: (id: string) =>
      gravar(() => nuvem.apagarPerfil(id), (c) => ({
        perfis: c.perfis.filter((p) => p.id !== id),
        registros: c.registros.filter((r) => r.perfilId !== id),
      })),
    async substituirTudo(novos: Dados) {
      const salvou = await gravar(() => nuvem.importar(novos, true), () => ({ perfis: novos.perfis, registros: novos.registros }))
      if (salvou) usarPerfil(novos.perfilAtualId)
      return salvou
    },
    /** Soma à conta sem alterar o que já está nela. */
    acrescentar: (novos: Dados) =>
      gravar(() => nuvem.importar(novos, false), (c) => ({
        perfis: juntar(c.perfis, novos.perfis),
        registros: juntar(c.registros, novos.registros),
      })),
  }
}
