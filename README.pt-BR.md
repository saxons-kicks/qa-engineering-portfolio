# Portfólio de Engenharia de QA

[English version](README.md)

[![CI](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml)
[![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33)](https://playwright.dev)
[![Node](https://img.shields.io/badge/Node-22-339933)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

Portfólio de QA baseado em evidências. Cada case ataca um produto real, automatiza
os caminhos de maior risco de ponta a ponta e documenta o que a automação
realmente encontrou — não apenas o caminho feliz.

**[Relatório Playwright mais recente](https://saxons-kicks.github.io/qa-engineering-portfolio/reports/case-01/)**

## Cases

| #   | Case                                                   | O que comprova                                                                                                                                                                                                             | Status    |
| --- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 01  | [Kerygma — PWA offline-first](docs/CASE_01_KERYGMA.md) | Playwright + TypeScript, POM, seed determinístico de IndexedDB, modo offline com service worker real, gate de acessibilidade com axe, validação de artefatos binários (PPTX/PDF/ZIP), emulação mobile em Chromium e WebKit | Entregue  |
| 02  | API REST + testes de contrato                          | Contratos de schema, caminhos negativos, fronteiras de autenticação, verificações provider/consumer                                                                                                                        | Planejado |
| 03  | [Hortifruti — caixa mobile](docs/CASE_03_HORTIFRUTI.md) | Jornadas Maestro em YAML no shell Capacitor real + provas nativas Appium: contextos WebView/nativo, layout medido com barras do sistema, trava de scroll, PDF do recibo; gate axe na viewport de celular | Entregue  |
| 04  | Performance e confiabilidade                           | Perfil de carga em k6, thresholds de SLO, tendência no CI                                                                                                                                                                  | Planejado |
| 05  | Avaliação de features de IA/LLM                        | Harness de eval determinístico, rubricas, orçamento de regressão                                                                                                                                                           | Planejado |

## Case 01 em resumo

- 6 arquivos de spec, **34 testes passando** nos perfis desktop Chromium, Pixel 7
  e iPhone 14 (18 desktop + 8 mobile por dispositivo).
- Cobre o ciclo completo importar → editar → exportar → backup → restaurar,
  incluindo uma imagem de 8–10 MB dentro de um PPTX e um ciclo de apagar e
  recuperar todo o IndexedDB.
- Roda contra o **build de produção com service worker ativo**, então o
  comportamento offline é exercitado de verdade, sem mocks.
- Acessibilidade é gate, não detalhe: `@axe-core/playwright` reprova a suíte em
  violações sérias/críticas de WCAG 2.1 A/AA.
- Nenhum `waitForTimeout` — uma checagem do repositório garante asserções
  web-first (`npm run verify:no-waitfor`).

### O que a automação encontrou

O relato completo está em [docs/BUG_HUNTING_LOG.md](docs/BUG_HUNTING_LOG.md).

| Achado                                                                                                                                  | Impacto                                                 | Resolução                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Conversão base64 síncrona travava a UI ao importar imagem de 8–10 MB                                                                    | Import estourava o timeout (>30 s); app parecia travado | Trocada por conversão assíncrona com `Blob` + `FileReader` — o mesmo import conclui em ~2,4 s   |
| 7 violações sérias de acessibilidade (selects sem rótulo, texto com baixo contraste, botões de excluir só com ícone sem nome acessível) | Usuários de leitor de tela e teclado ficavam bloqueados | Corrigidas no app; a suíte axe roda em todo build                                               |
| Busca de versículo não faz nada enquanto o dataset BLIVRE (4 MB) carrega                                                                | Usuário clica em "Buscar Bíblia" e não recebe retorno   | Reproduzido de forma determinística na suíte; política de retry documentada e correção proposta |
| Importar um único sermão abre o editor em vez de voltar à biblioteca                                                                    | Nossas primeiras asserções estavam erradas, não o app   | Intenção do teste corrigida para validar o editor e depois a persistência na biblioteca         |

## Case 03 em resumo

- 7 arquivos de spec, **29 testes passando** na viewport 360×800 contra o build
  de produção de um caixa (Capacitor + React).
- 7 fluxos Maestro em emulador Android (API 37): smoke, catálogo, pesagem,
  valor direto + item avulso, checkout em dinheiro/Pix, guardrails e licença.
- 2 provas Appium que o navegador não entrega: troca `NATIVE_APP` ↔
  `WEBVIEW_*`, limites nativos do WebView comparados a `wm size` (o shell fica
  entre as barras de 24 dp; `env(safe-area-inset-*)` é 0), `scrollBy`
  programático que não move a página sob a folha de pagamento, e o PDF do
  recibo lido do cache do app (`%PDF-`, 5552 bytes).
- Dinheiro é verificado ponta a ponta: 0,500 kg × R$ 10,00 = R$ 5,00; R$ 10,00
  direto + R$ 5,00 avulso = R$ 15,00; R$ 20,00 em dinheiro → R$ 15,00 de troco.
- Os fluxos de dispositivo começam do estado limpo, criam o produto fictício
  que precisam e usam `scrollUntilVisible` + a ordem de foco por TAB, sem
  coordenadas e sem sleeps.

### O que o Case 03 encontrou

| Achado                                                                 | Impacto                                             | Resolução                                                          |
| ---------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------ |
| Formulário de novo produto sem nomes programáticos (só placeholders)   | Leitor de tela não distinguia os 5 campos            | Pares `label`/`htmlFor` + locators por label; novo gate de axe       |
| Shell usa `env(safe-area-inset-*)`, mas não é edge-to-edge na API 37   | Insets valem 0; risco latente em edge-to-edge real  | Appium valida limites medidos do WebView, não uma promessa full-bleed |
| 4 defeitos de contraste/rótulo no caixa e no resumo do dia             | Caixa inutilizável para usuários de baixa visão     | Corrigidos no app; gate axe em todo build                           |

## Matriz de habilidades

Mapeada a partir dos requisitos vistos em vagas de QA/SDET de 2026
(detalhes e ressalvas em [docs/TEST_STRATEGY.md](docs/TEST_STRATEGY.md)).

| Habilidade                              | Evidência no portfólio                                                                         |
| --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Playwright + TypeScript                 | Case 01: page objects, fixtures customizadas, matriz paralela, trace/screenshot/vídeo em falha |
| Testes de acessibilidade                | Case 01 + Case 03: gates axe e correções no produto (contraste, rótulos, nomes)                |
| Testes offline/PWA                      | Case 01: service worker real, reload e busca com zero rede                                     |
| APIs e contratos                        | Case 02 (planejado)                                                                            |
| Gates de qualidade em CI/CD             | GitHub Actions: lint, typecheck, unit, E2E e publicação do relatório HTML no Pages             |
| Validação de binários/documentos        | Case 01: leitura de ZIP do PPTX, assinatura de PDF, notas do apresentador e PNGs embutidos     |
| Performance                             | Case 04 (planejado, k6)                                                                        |
| Automação mobile                        | Case 03: jornadas Maestro + provas nativas Appium (UiAutomator2) em APK Capacitor               |
| Testes assistidos por IA / evals de LLM | Case 05 (planejado)                                                                            |
| Reporte e triagem de bugs               | `docs/BUG_HUNTING_LOG.md`, cenários reproduzíveis e evidência antes/depois                     |

## Estrutura do repositório

```
cases/01-kerygma-pwa-e2e/   Suíte Playwright do PWA Kerygma
  src/pages/                Page objects
  src/fixtures/             Fixtures determinísticas (seed do IndexedDB)
  src/support/              Inspetores de binários e builders de PPTX
  tests/                    Seis specs, com tags @core/@offline/@a11y/@artifacts
cases/03-hortifruti-mobile/ Playwright (viewport de celular) + Maestro + Appium do caixa
  src/                      Page object e fixtures do store local
  tests/                    Sete specs (dinheiro, catálogo, checkout, a11y, licença)
  maestro/                  Sete jornadas em YAML e subfluxos compartilhados
  appium/                   Runner e specs de provas nativas
packages/test-kit/          Helpers compartilhados com testes unitários
docs/                       Estratégia, relatórios dos cases, log de bugs, ADRs
site/                       Landing page publicada no GitHub Pages
```

## Rodando localmente

Requisitos: Node 22+, npm 10+.

```bash
git clone https://github.com/saxons-kicks/qa-engineering-portfolio.git
cd qa-engineering-portfolio

# O app testado fica em um repositório próprio.
git clone https://github.com/saxons-kicks/kerygma.git ../kerygma

npm install
npm run verify        # lint + typecheck + unit + guarda anti-flake
npm run test:e2e      # build do app e matriz completa nos 3 projetos
```

Se o app estiver em outro caminho:

```bash
KERYGMA_APP_DIR=/caminho/absoluto/para/kerygma npm run test:e2e
```

Os relatórios ficam em `cases/01-kerygma-pwa-e2e/playwright-report/`.
Use `KERYGMA_PORT` se a porta padrão estiver ocupada.

### Case 03 — caixa

A camada web roda do mesmo jeito (o app é privado, então precisa de um checkout
local):

```bash
CAIXA_APP_DIR=/caminho/absoluto/para/hortifruti-caixa npm run test:web:case03
```

As camadas de dispositivo precisam de um emulador com o APK de debug instalado:

```bash
npm run test:device:case03   # Maestro: 7 jornadas
npm run test:appium:case03   # Appium: 2 provas nativas
```

Ambas saem com código 2 (nunca um falso verde) quando faltam emulador, APK ou
Appium. Detalhes e evidências: [relatório do Case 03](docs/CASE_03_HORTIFRUTI.md).

## CI

`.github/workflows/ci.yml` roda em todo push e pull request:

1. análise estática e testes unitários (`npm run verify`);
2. matriz Playwright completa do Kerygma contra o build de produção do app;
3. a suíte web do Case 03 quando a variável `CAIXA_REPO` do repositório estiver
   definida (o job é pulado sem erro caso contrário, para forks continuarem verdes);
4. upload dos relatórios HTML, resumos JSON, JUnit XML, traces e vídeos;
5. na `main`, publicação dos relatórios no GitHub Pages.

As camadas Maestro e Appium são locais: exigem emulador ligado e o APK de debug,
então a CI não finge executá-las.

## Documentação

- [Estratégia de testes](docs/TEST_STRATEGY.md)
- [Relatório do Case 01](docs/CASE_01_KERYGMA.md)
- [Relatório do Case 03](docs/CASE_03_HORTIFRUTI.md)
- [Log de caça a bugs](docs/BUG_HUNTING_LOG.md)
- Decisões de arquitetura: [workspaces/test-kit](docs/adr/0001-npm-workspaces-and-test-kit.md),
  [build de produção](docs/adr/0002-playwright-production-build.md),
  [Maestro vs Appium](docs/adr/0003-mobile-automation-maestro-vs-appium.md),
  [k6 vs JMeter](docs/adr/0004-performance-k6-vs-jmeter.md)

## Sobre

Mateus Meneses — QA Engineer.
[GitHub](https://github.com/saxons-kicks) ·
[LinkedIn](https://www.linkedin.com/in/mateus-meneses-236355231/)

Licenciado sob [MIT](LICENSE). O Kerygma e seu dataset bíblico têm avisos
próprios — veja [NOTICE](NOTICE).
