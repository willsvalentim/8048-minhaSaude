# Minha Saúde

Aplicação web para registrar glicemia, peso e dados do relógio e acompanhar a evolução ao longo do tempo. Projeto de estudo de front-end com Vite, React e TypeScript.

Cada perfil pode ter metas e faixas-alvo próprias. O plano do projeto está em `.claude/plans/PLANO.md`.

O app organiza registros. Ele não faz diagnóstico nem recomenda tratamento.

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 22.12 ou mais recente e de um projeto no Supabase (veja a próxima seção). No terminal, dentro desta pasta:

```
npm install
npm run dev
```

Abra o endereço que aparecer, normalmente http://localhost:5173.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o app para desenvolvimento |
| `npm test` | Roda os testes |
| `npm run lint` | Procura problemas no código |
| `npm run build` | Confere os tipos e gera a versão final em `dist` |

## Como preparar o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, cole e rode uma vez o conteúdo de `supabase/migrations/20261225160039_perfis_e_registros.sql`.
3. Em **Authentication > URL Configuration**, coloque `http://localhost:5173` em **Site URL**. É para lá que o link de confirmação do e-mail leva.
4. Copie `.env.example` para `.env.local` e preencha com a URL do projeto e a chave **publishable**. Nunca use a chave secreta (`sb_secret_` ou `service_role`) no app.
5. Reinicie o `npm run dev`.

## Como o código está organizado

| Lugar | O que tem |
| --- | --- |
| `src/tipos.ts` | Os tipos de perfil e registro. Comece por aqui |
| `src/lib/` | Regras sem interface: validação, formatos, resumo, metas e gráfico |
| `src/lib/nuvem.ts` | Leitura e gravação no Supabase |
| `supabase/migrations/` | Tabelas e regras de acesso do banco |
| `src/useDados.ts` | Hook que busca os dados da conta e grava as mudanças |
| `src/componentes/` | Peças reutilizadas: campos, botões de opção, gráfico e ilustrações |
| `src/telas/` | Uma tela por arquivo |
| `src/App.tsx` | Sessão, menu e troca de telas |
| `src/estilos.css` | Todos os estilos |

## Onde ficam os dados

No Supabase, em um banco Postgres. Cada conta só acessa as próprias linhas, por regras do próprio banco (Row Level Security). O app precisa de internet. Use a tela Cópia para exportar um arquivo.

Versões antigas guardavam tudo no `localStorage`, na chave `minha-saude`. Se houver dados ali, a tela Cópia oferece enviá-los para a conta.

O tema (claro ou escuro) e o perfil em uso ficam no navegador, nas chaves `minha-saude-tema` e `minha-saude-perfil`. O tema não entra na cópia. Até a pessoa escolher, vale o tema do sistema.
