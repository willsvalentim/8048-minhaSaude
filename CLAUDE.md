# Minha Saúde

App web para acompanhar glicemia, peso e dados do relógio. Vite, React e TypeScript, com os dados no Supabase (Postgres com RLS e login). O app usa só a chave publishable; a secreta nunca entra no código nem no `.env.local`. A organização do código está no `README.md`.

## Planos
- Salve todo plano (fases, funcionalidades, refatorações) em `.claude/plans/`, dentro desta pasta. Nunca na raiz, em `docs/` ou na pasta de planos do usuário (`~/.claude/plans`).
- O plano geral é `.claude/plans/PLANO.md`. Leia-o antes de começar uma fase e atualize a seção "Status" ao concluir uma etapa.

## Antes de dizer que terminou
Sempre verifique se a aplicação está funcionando antes de responder que o trabalho foi concluído:
1. Rode `npm test`, `npm run lint` e `npm run build`. Os três precisam passar.
2. Abra o app no navegador e confira a mudança de fato, sem erros no console. Se `npm run dev` avisar que já há um servidor deste projeto, use o endereço que ele informar e não encerre esse servidor.
3. Se a mudança alterou o layout ou o visual, principalmente cores, use a skill `conferir-contraste` (`.claude/skills/conferir-contraste/SKILL.md`).
4. Se algo não pôde ser verificado, diga exatamente o quê.

Não diga que está pronto só porque o build passou.
