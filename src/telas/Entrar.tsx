import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Abertura } from '../componentes/Abertura'
import { Campo } from '../componentes/Campo'
import { explicarErro } from '../lib/nuvem'
import { supabase } from '../lib/supabase'

const SENHA_MINIMA = 8

const ERROS: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail pelo link que enviamos e depois entre.',
  user_already_exists: 'Já existe uma conta com este e-mail. Entre com a sua senha.',
  email_address_invalid: 'Este e-mail não foi aceito. Confira se está certo.',
  weak_password: 'Esta senha é fraca. Use uma mais longa, com letras e números.',
  over_email_send_rate_limit: 'O limite de e-mails de confirmação foi atingido. Tente de novo mais tarde.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Espere alguns minutos.',
  signup_disabled: 'A criação de contas está desativada neste projeto.',
}

export function Entrar() {
  const [criando, setCriando] = useState(false)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (enviando) return
    setAviso('')
    if (!email.trim() || !senha) return setErro('Digite o e-mail e a senha.')
    if (criando && senha.length < SENHA_MINIMA) return setErro(`Use uma senha com pelo menos ${SENHA_MINIMA} caracteres.`)
    setErro('')
    setEnviando(true)
    const dados = { email: email.trim(), password: senha }
    // Quando dá certo e já há sessão, o App troca de tela sozinho.
    const { data, error } = criando
      ? await supabase.auth.signUp({ ...dados, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword(dados)
    setEnviando(false)
    if (error) return setErro(ERROS[error.code ?? ''] ?? explicarErro(error))
    if (!data.session) {
      setCriando(false)
      setSenha('')
      setAviso('Enviamos um link para o seu e-mail. Abra-o para confirmar a conta e depois entre. Se você já tinha conta, entre com a sua senha.')
    }
  }

  return (
    <Abertura titulo={criando ? 'Criar conta' : 'Entrar'}>
      <p className="texto">Acompanhe glicemia, peso e dados do relógio. Os registros ficam na sua conta, e você pode abri-los em outro aparelho.</p>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      <form className="cartao formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="E-mail" type="email" autoComplete="email" value={email} aoMudar={(v) => { setEmail(v); setErro('') }} />
        <Campo
          rotulo={criando ? `Senha (pelo menos ${SENHA_MINIMA} caracteres)` : 'Senha'}
          type="password"
          autoComplete={criando ? 'new-password' : 'current-password'}
          value={senha}
          aoMudar={(v) => { setSenha(v); setErro('') }}
        />
        {erro && <p role="alert" className="erro">{erro}</p>}
        <div className="acoes">
          <button type="submit" className="botao principal">{enviando ? 'Aguarde…' : criando ? 'Criar conta' : 'Entrar'}</button>
          <button type="button" className="botao" onClick={() => { setCriando(!criando); setErro(''); setAviso('') }}>
            {criando ? 'Já tenho conta' : 'Criar uma conta'}
          </button>
        </div>
      </form>
    </Abertura>
  )
}
