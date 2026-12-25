# MinhaSaúde — Levantamento de necessidades e features

## Context
Aplicação front-end para acompanhamento pessoal de saúde (glicemia e peso) em linha do tempo, com futura ingestão de dados de relógios/apps de saúde. Projeto vazio (nenhum código ainda). Este plano define necessidades e features **antes** de codar.

Decisões do usuário:
- **Entrada de dados:** só manual no MVP; importação/integração vem depois.
- **Dispositivo:** Samsung / Xiaomi / outros (formatos variados → importação futura via CSV genérico, não um formato único).
- **Armazenamento:** ~~local no navegador, sem backend~~. Mudou em 2026-12-25: Supabase, com login. Veja `SUPABASE.md`. Os trechos abaixo que falam em dados só locais são da decisão antiga.
- **Glicemia:** pontual (glicosímetro) **e** contínua (CGM).

## Necessidades (o que o usuário precisa resolver)
1. Registrar rapidamente glicemia e peso sem fricção.
2. Ver a evolução no tempo e perceber tendências.
3. Entender se está "dentro da faixa" e acompanhar **metas pessoais** que mantenham a motivação.
4. Dar contexto às medições (jejum, pós-refeição, remédio, exercício) para interpretá-las.
5. Levar os dados ao médico (relatório/exportação).
6. Manter os dados seguros e sob controle (sem enviar a terceiros).

## Features por fase

### MVP (Fase 1)
- **Registro de glicemia:** valor (mg/dL), data/hora, momento (jejum, pré/pós-refeição, antes de dormir, madrugada), nota.
- **Registro de peso:** valor (kg), data/hora, nota.
- **Linha do tempo unificada:** lista cronológica + gráfico de linhas; filtro por período (7d/30d/90d/1a/tudo) e por tipo.
- **Faixas-alvo configuráveis:** limites de glicemia (padrão: jejum 70–99, pós-refeição <140) e meta de peso; destaque visual de valores fora da faixa.
- **Resumo/dashboard:** última medição, média, mín/máx, % de tempo na faixa, variação de peso no período.
- **Editar/excluir registros.**
- **Metas pessoais (motivação):** o usuário define metas (ex.: peso-alvo e prazo, % de tempo na faixa de glicemia, nº de registros/semana); barra de progresso, marcos atingidos e mensagens de incentivo no dashboard. Metas e faixas-alvo são a base da motivação do app.
- Dados do MVP ficam **em memória** (somem ao recarregar) até a Fase 2 trazer persistência — aceitável para validar UX, mas deve ser comunicado na tela.

### Fase 2 — Persistência, adaptação e contexto
- **Persistência local** (IndexedDB) + **exportar/importar backup JSON** (movido do MVP a pedido do usuário).
- **Responsivo mobile-first** (uso diário no celular), PT-BR, tema claro/escuro (movido do MVP a pedido do usuário).
- Evolução das metas: streaks de registro, histórico de metas concluídas, conquistas.
- Tags de contexto (refeição, exercício, medicação, estresse, sono).
- Glicemia: estatísticas clínicas (média, desvio, CV, estimativa de HbA1c/GMI, tempo no alvo/acima/abaixo).
- Peso: IMC (com altura), média móvel, tendência.
- Correlação peso × glicemia na mesma linha do tempo.
- Lembretes (notificações do navegador/PWA).
- Exportar CSV e relatório imprimível/PDF para o médico.

### Fase 3 — Importação de dados de relógio/CGM
- Importador de **CSV genérico com mapeamento de colunas** (cobre Samsung Health, Xiaomi/Mi Fitness, Libre etc.).
- Dedupe por timestamp; pré-visualização antes de confirmar.
- Suporte a alta densidade de pontos (CGM): agregação/downsampling no gráfico, visão "perfil diário" (AGP).
- Outras métricas do relógio (passos, sono, FC) como camadas opcionais.

### Futuro (fora de escopo agora)
- Integração direta via API/OAuth (exige backend), sincronização multi-dispositivo, login, compartilhamento com médico.

## Requisitos não funcionais
- **Privacidade/LGPD:** dado de saúde é sensível; tudo local, sem analytics/terceiros; avisar que limpar dados do navegador apaga tudo (daí o backup).
- **Aviso:** app de acompanhamento, não substitui orientação médica; sem diagnóstico.
- **Acessibilidade** (contraste, não depender só de cor), **PWA offline**.
- **Validação** de entradas (faixas plausíveis, unidade mg/dL vs mmol/L configurável).

## Modelo de dados (rascunho)
- `Measurement { id, type: 'glucose'|'weight', value, unit, timestamp, context?, tags[], note?, source: 'manual'|'import' }`
- `Settings { glucoseRanges, weightGoal, heightCm?, units, theme }`

## Stack sugerida (a confirmar antes de codar)
Vite + React + TypeScript; Dexie (IndexedDB); Recharts ou uPlot (CGM denso); Vitest + Testing Library; PWA via vite-plugin-pwa.

## Próximos passos
1. Validar este escopo (ajustar fases/prioridades).
2. Confirmar stack e unidades (mg/dL).
3. Criar estrutura do projeto e implementar o MVP em fatias: modelo (estado em memória) → registro → timeline/gráfico → faixas e metas/dashboard. Fase 2 começa por persistência + backup.

## Verificação (quando houver código)
- Rodar app local, registrar medições, ver gráfico/filtros, recarregar (persistência), exportar e reimportar JSON, testar em viewport mobile; testes unitários das estatísticas (média, % na faixa, GMI).

## Status (2026-12-25)
Este plano foi copiado do projeto `8048-minhaSaude-main`. O status abaixo é o deste projeto (`Minha Saúde`), que não usa Dexie nem Recharts.

- **Fase 1 (MVP):** concluída. Os últimos itens foram faixas-alvo, metas com progresso, resumo do período e filtros de período (7, 30 e 90 dias, 1 ano e tudo).
- **Fase 2, feito:** persistência local, cópia JSON (exportar e importar com validação), layout para celular, tema claro/escuro.
- **Fase 2, pendente:** tags de contexto, GMI/desvio/CV, IMC e média móvel, correlação peso × glicemia, lembretes, streaks/conquistas, exportar CSV e relatório PDF.
- **Fase 3:** não iniciada. Passos, sono e batimentos já podem ser digitados à mão; falta importar CSV.
- **Backend Supabase:** no ar em 2026-12-25 e testado no projeto real (salvar, editar, excluir, recarregar e isolamento entre contas). Pendente: testar o cadastro com o e-mail de confirmação. Plano em `SUPABASE.md`.
- **Além do plano:** vários perfis na mesma conta; layout novo (menu no topo, abertura com arcos, ilustrações em SVG, tons de azul e verde-menta), em 2026-12-25.
