# Supabase como backend

## Contexto
Decisão do usuário em 2026-12-25: guardar os dados em um banco real (Supabase na nuvem), com login por e-mail e senha. Substitui a decisão "tudo local" do `PLANO.md`.

## Decisões
- **Isolamento por conta:** toda linha tem `user_id`, e a RLS só libera as linhas da própria conta. O app usa apenas a chave publishable.
- **Perfis continuam existindo** dentro da conta. O perfil em uso é uma preferência do aparelho e fica no `localStorage`.
- **Sem uso offline** nesta versão. Se uma gravação falha, o app avisa e mantém a tela como estava.
- **Ids em texto**, gerados no app, para aceitar as cópias e os dados antigos. A chave primária é `(user_id, id)`.
- **Importação em uma única transação** (função `importar_dados`): se algo falha, nada muda.
- **Dados antigos do navegador:** enviados por um botão, somando aos da conta. Só são apagados do navegador se a pessoa pedir.

## Etapas
- [x] SQL em `supabase/migrations/`
- [x] Cliente, camada de dados (`src/lib/nuvem.ts`) e `useDados` assíncrono
- [x] Telas de entrar, criar conta e sair
- [x] Envio dos dados antigos
- [x] Textos de privacidade, README e script de contraste
- [x] Projeto criado, SQL aplicado e `.env.local` preenchido
- [ ] Usuário: ajustar o Site URL e testar o cadastro com o e-mail de confirmação
- [x] Teste no Supabase real: entrar, salvar, editar, excluir, recarregar e conferir que uma conta não vê os dados da outra

## Fica para depois
- Recuperar a senha pelo app
- Excluir a conta pelo app
- Uso offline com sincronização
