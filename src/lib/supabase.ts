import { createClient } from '@supabase/supabase-js'

const url: string = import.meta.env.VITE_SUPABASE_URL ?? ''
const chave: string = import.meta.env.VITE_SUPABASE_KEY ?? ''

function conferirConfiguracao(): string {
  if (!/^https?:\/\/[^/\s]+/.test(url) || !chave) return 'Crie o arquivo .env.local a partir do .env.example, com a URL e a chave publishable do seu projeto Supabase. Depois, reinicie o npm run dev.'
  if (url.includes('seu-projeto') || chave.endsWith('...')) return 'O arquivo .env.local ainda tem os valores de exemplo. Troque pela URL e pela chave do seu projeto Supabase.'
  if (chave.startsWith('sb_secret_')) return 'A chave no .env.local é a secreta, que dá acesso a todos os dados. Troque pela chave publishable.'
  return ''
}

export const erroConfiguracao = conferirConfiguracao()

/** Se houver erro de configuração, o App mostra o aviso e não chega a usar o cliente. */
export const supabase = createClient(
  erroConfiguracao ? 'http://localhost' : url,
  erroConfiguracao ? 'sem-chave' : chave,
  { auth: { storageKey: 'minha-saude-sessao' } },
)
