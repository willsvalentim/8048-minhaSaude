---
name: conferir-contraste
description: Confere o alto contraste do Minha Saúde no navegador. Use SEMPRE que alterar o layout ou o visual do app, antes de dizer que terminou, e principalmente ao mudar cores, tema claro ou escuro, degradês, transparências, fontes, bordas, ícones, botões ou gráficos (src/estilos.css, src/telas, src/componentes, index.html). Use também quando pedirem para verificar contraste, acessibilidade visual ou legibilidade.
---

# Conferir contraste

Confira todos os elementos que a mudança alterou, nos dois temas. Uma cor em variável do CSS (`--texto-suave`, por exemplo) alcança todos os lugares que a usam, então mudança de cor pede a conferência completa.

## Passos

1. **Liste o que mudou:** seletores, variáveis de cor e telas afetadas. Tela, estado ou elemento novo que o script ainda não visita entra em `TELAS`, no começo de `scripts/conferir.mjs`.
2. **Rode a conferência**, na pasta do projeto. Leva cerca de 30 segundos:

   ```
   node .claude/skills/conferir-contraste/scripts/conferir.mjs
   ```

3. **Corrija os REPROVADOS que a sua mudança causou** e rode de novo até zerar. Prefira ajustar a variável de cor, e não um elemento isolado. Problema que já existia: relate e pergunte antes de mudar.
4. **Avalie cada item de ATENÇÃO** entre os elementos alterados. Chegue ao ideal quando der sem descaracterizar o visual; se não der, diga no relato.
5. **Olhe as imagens** da pasta que o script informa: `claro-*`, `escuro-*` e `cores-forcadas-*`. Veja também o que ele não mede (abaixo).
6. **Relate** (modelo abaixo).

## Critérios

| Elemento | Mínimo (AA): reprova | Ideal (AAA): atenção |
| --- | --- | --- |
| Texto | 4,5:1 | 7:1 |
| Texto grande (24px, ou 18,66px em negrito) | 3:1 | 4,5:1 |
| Borda de campo, ícone de botão, linha de gráfico, barra de progresso, contorno de foco | 3:1 | - |

No modo de alto contraste do Windows (cores forçadas), os fundos somem. O item escolhido e o preenchimento das barras precisam continuar visíveis, por exemplo com borda, sublinhado ou `@media (forced-colors: active)`.

Não arredonde para cima: 4,49 reprova.

## Opções

- `--telas painel,metas`: só essas telas. Serve para iterar; a última rodada é a completa.
- `--seletor ".cartao"`: só os elementos dentro do seletor.
- `--css ":root{--texto-suave:#234}"`: testa uma cor sem alterar arquivos. Para o tema escuro, use `:root[data-tema='escuro']{...}`.
- `--url http://localhost:5173/`: usa um servidor específico, que precisa ter o `.env.local` preenchido. Sem ela, o script abre um servidor temporário com configuração de teste e o encerra no fim.

Saída 0: nada reprovado. Saída 1: há reprovados ou problema com cores forçadas. Saída 2: a conferência não rodou, então não diga que o contraste está certo.

O script usa Chrome ou Edge em um perfil temporário, com dados fictícios. Ele responde no lugar do Supabase (`responderBanco`), então os registros da pessoa não são lidos nem alterados. Pedido novo ao banco no app: acrescente ali.

## O que o script não mede

Confira nas imagens, se a mudança tocou nisso:
- ilustrações e o anel do Painel (a informação deles também está em texto);
- a linha do gráfico em relação a outra linha, e o ponto em destaque;
- informação passada só pela cor: precisa haver texto, forma ou ícone junto;
- estados que não estão em `TELAS`.

Se um resultado parecer errado, compare com a imagem antes de descartá-lo, e diga por que descartou.

## Relato

- Elementos conferidos e temas.
- Corrigidos: elemento, contraste antes e depois.
- O que ficou abaixo do ideal, e o motivo.
- Problemas que já existiam, sem corrigir.
- O que não pôde ser verificado.
