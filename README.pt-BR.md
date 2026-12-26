<div align="center">

<img src="docs/assets/banner.svg" alt="QA Engineering Portfolio — evidência acima de promessas. Playwright, Maestro e Appium em dois produtos reais." width="100%">

**Casos de QA independentes contra software real. Toda afirmação aponta para um teste executável.**

[![CI](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml)
[![Relatório Playwright](https://img.shields.io/badge/último%20relatório-Case%2001-2EAD33)](https://saxons-kicks.github.io/qa-engineering-portfolio/reports/case-01/)
[![Testes](https://img.shields.io/badge/testes%20web-63%20passando-2EAD33)](#visão-geral)
[![Maestro](https://img.shields.io/badge/Maestro-7%20jornadas-6C4CF1)](https://maestro.dev)
[![Appium](https://img.shields.io/badge/Appium-2%20provas%20nativas-EE376D)](https://appium.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)](https://www.typescriptlang.org)
[![Licença](https://img.shields.io/badge/licença-MIT-blue)](LICENSE)

[Site](https://saxons-kicks.github.io/qa-engineering-portfolio/) ·
[Relatório do Case 01](docs/CASE_01_KERYGMA.md) ·
[Relatório do Case 03](docs/CASE_03_HORTIFRUTI.md) ·
[Estratégia de testes](docs/TEST_STRATEGY.md) ·
[Log de bugs](docs/BUG_HUNTING_LOG.md) ·
[English](README.md)

</div>

---

## Por que este repositório existe

A maioria dos repositórios de teste mostra que os testes existem. Este mostra
**o que os testes encontraram**.

Cada caso pega um produto real, modela os riscos que de fato machucariam seus
usuários, automatiza esses riscos na camada mais barata capaz de ver a falha e
registra os defeitos com causa raiz e cobertura de regressão. Sem screenshots
inventados, sem execuções de dispositivo fictícias, sem teatro de "100% de
cobertura" — só evidência que você reproduz com dois comandos.

Dois casos entregues:

| Caso | Produto | A pergunta de risco que ele responde |
| --- | --- | --- |
| **01 — Kerygma** | PWA pública de sermões, offline-first | *O app sobrevive sem rede, com arquivos reais e com usuários só de teclado?* |
| **03 — Hortifruti** | Caixa de feira em Capacitor (app privado) | *Um preço errado, um produto oculto ou uma venda perdida chegam ao cliente?* |

## Visão geral

| Métrica | Valor |
| --- | --- |
| Execuções de teste web | **63** — Case 01: 34 (18 desktop + 8 por perfil mobile) · Case 03: 29 |
| Jornadas de dispositivo | **7** fluxos Maestro em shell Android real (API 37) |
| Provas nativas | **2** specs Appium: contextos, layout medido, trava de scroll, artefato PDF |
| Testes unitários | **8** nos helpers compartilhados do `test-kit` |
| Defeitos registrados | **9** (3 KER + 6 HOR) com causa raiz, correção e teste de regressão, mais 2 lições de design de teste |
| Sleeps fixos | **0** — garantido por um scan que quebra o build |
| Medições de layout | Medidas, não supostas: `y=63`, 411×866 px CSS, insets `0px` |

## Leia em 5 minutos

1. **Veja uma falha capturada.** [`docs/BUG_HUNTING_LOG.md`](docs/BUG_HUNTING_LOG.md)
   — dez achados, cada um com o cenário que falhou e o teste que hoje o protege.
2. **Veja o método.** [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) — modelo
   de risco, escolha de camadas, regras de determinismo e os gates da CI.
3. **Veja o código.** O Case 01 fica em
   [`cases/01-kerygma-pwa-e2e/`](cases/01-kerygma-pwa-e2e/), o Case 03 em
   [`cases/03-hortifruti-mobile/`](cases/03-hortifruti-mobile/). Ambos são
   pequenos, tipados e legíveis sem guia.

## Começando

```bash
git clone https://github.com/saxons-kicks/qa-engineering-portfolio.git
cd qa-engineering-portfolio
npm ci
npm run verify        # lint + tipos + unitários + scan de sleeps + sintaxe dos fluxos
```

`verify` só precisa de Node 22. As suítes de navegador precisam do produto sob
teste (o Case 01 é público; o Case 03 é privado):

```bash
git clone https://github.com/saxons-kicks/kerygma ../kerygma
KERYGMA_APP_DIR=../kerygma npm run test:e2e        # 34 testes, 3 perfis de navegador
```

As **camadas de dispositivo** exigem um emulador com o APK de debug instalado e
são deliberadamente locais:

```bash
npm run test:device:case03    # 7 jornadas Maestro
npm run test:appium:case03    # 2 provas Appium
```

Ambas saem com código `2` — nunca um falso verde — quando faltam emulador, APK
ou Appium.

## Os casos

### Case 01 — Kerygma: PWA offline-first

Um editor e apresentador de sermões que precisa funcionar no salão da igreja
sem sinal. A suíte dirige o **build de produção** e um service worker real, não
um dev server com offline simulado por test double.

| Camada | O que ela prova |
| --- | --- |
| Semeadura de IndexedDB | Fixtures determinísticas; um reload real sobrevive com os dados |
| Service worker | Replay de rotas offline; assets em cache antes de a rede cair |
| Canvas / PPTX / PDF | Exportações são parseadas no Node — estrutura ZIP, header PDF, PNGs 1080p, notas do apresentador, round-trip de backup |
| Acessibilidade | Gate axe WCAG 2.1 A/AA; edição só com teclado |
| Mobile | Emulação Pixel 7 e iPhone 14 com toque e viewport de celular |

**Encontrou:** um import de PPTX que travava a UI, sete violações sérias de
acessibilidade e uma busca de versículo silenciosamente ignorada — além de dois
falsos positivos pegos antes de virarem testes ruins. Relatório completo:
[`docs/CASE_01_KERYGMA.md`](docs/CASE_01_KERYGMA.md).

### Case 03 — Hortifruti: caixa mobile

Um caixa de feira rodando em shell Capacitor num Android barato: pesagem de
hortifruti, teclado de valor direto, itens avulsos, checkout em dinheiro/Pix,
PDF de recibo e licença de teste vinculada ao aparelho. O app privado é testado
de três formas:

```mermaid
flowchart LR
    app["APK Hortifruti<br/>Capacitor + React"]
    web["Playwright<br/>360×800 · store semeado"]
    mae["Maestro<br/>7 jornadas de usuário"]
    apm["Appium<br/>provas nativas"]

    web -->|"bundle de produção"| app
    mae -->|"shell real, clearState"| app
    apm -->|"NATIVE_APP ↔ WEBVIEW"| app
```

A camada de dispositivo produziu medições, não opiniões: o WebView começa em
`y=63` e termina 63 px acima da base (barras de 24 dp), enquanto
`env(safe-area-inset-*)` vale `0px` — então a prova valida esses invariantes em
vez de afirmar edge-to-edge. O PDF do recibo é lido do cache do app via
`adb run-as` e validado como arquivo real (`%PDF-`, 5552 bytes). A trava de
scroll da folha de pagamento é provada com `scrollBy` programático que deixa
`scrollY` em `0`.

**Encontrou:** quatro defeitos de contraste/rótulo no caixa, um formulário de
novo produto sem nomes programáticos e um shell que estiliza insets que nunca
recebe. Detalhes: [`docs/CASE_03_HORTIFRUTI.md`](docs/CASE_03_HORTIFRUTI.md).

## Como o repositório está organizado

```text
qa-engineering-portfolio/
├── cases/
│   ├── 01-kerygma-pwa-e2e/     Playwright + TypeScript, 6 specs, 3 projetos
│   │   ├── src/pages/          Page objects
│   │   ├── src/fixtures/       Semeadura do IndexedDB, dados determinísticos
│   │   └── src/support/        Inspetores binários (PPTX/PDF/ZIP)
│   └── 03-hortifruti-mobile/   Um produto, três camadas
│       ├── tests/              Camada web Playwright (360×800)
│       ├── maestro/            7 jornadas YAML + subfluxos compartilhados
│       └── appium/             Provas nativas e o runner
├── packages/test-kit/          Helpers compartilhados, com testes unitários
├── scripts/                    Build, servidor, runner de dispositivo e guardrails
├── docs/                       Estratégia, relatórios, log de bugs, ADRs
├── site/                       Landing page estática (GitHub Pages)
└── .github/workflows/ci.yml    O pipeline descrito abaixo
```

## Gates de qualidade

Tudo abaixo roda localmente com um comando e de novo na CI.

| Comando | Garante |
| --- | --- |
| `npm run lint` | ESLint em todo código-fonte, script e teste |
| `npm run typecheck` | Project references, TypeScript `strict` |
| `npm run test:unit` | 8 testes nos helpers (parsing de PNG/PPTX/PDF) |
| `npm run verify:no-waitfor` | Quebra o build em esperas por `waitForTimeout`/sleep |
| `npm run verify:case03` | Parseia as 7 jornadas Maestro; rejeita coordenadas e comandos desconhecidos |
| `npm run verify` | Tudo acima — o gate antes de um PR |
| `npm run test:e2e` | Case 01: 34 execuções em desktop e dois perfis mobile |
| `npm run test:web:case03` | Case 03: 29 testes em 360×800 |
| `npm run test:device:case03` | Case 03: 7 jornadas Maestro (emulador + APK) |
| `npm run test:appium:case03` | Case 03: 2 provas nativas (emulador + APK instalado) |

## CI

```mermaid
flowchart LR
    push["push / PR"] --> static["static<br/>lint · tipos · 8 unitários<br/>scan de sleeps · sintaxe"]
    static --> e2e["e2e<br/>faz checkout do Kerygma,<br/>roda 34 testes"]
    static --> c3{"CAIXA_REPO<br/>configurado?"}
    c3 -->|sim| c3w["case03-web<br/>faz checkout do app,<br/>roda 29 testes"]
    c3 -->|não| skip["pulado<br/>forks continuam verdes"]
    e2e --> pages["pages (só na main)<br/>relatório + landing page"]
    c3w --> pages
```

A CI roda os gates rápidos e as suítes de navegador a cada push. Ela **não**
finge rodar as camadas de dispositivo: Maestro e Appium precisam de emulador
ligado e APK instalado, então a evidência fica registrada neste repositório e é
reproduzível com os comandos acima. A partir da `main`, a CI publica a landing
page e o relatório do Case 01 — e também o do Case 03 quando `CAIXA_REPO` está
configurado.

## Regras que este repositório impõe

| Regra | Garantida por |
| --- | --- |
| Testar o build de produção, nunca o dev server | Configs dos casos; ADR 0002 |
| Semear estado de forma determinística; sem fixture compartilhada | Módulos de fixture, `clearState` por fluxo |
| Nada de sleep fixo — espere a condição | `verify:no-waitfor` |
| Acessibilidade é gate, não checklist | Scan axe nos dois casos; falha em serious/critical |
| Todo defeito registrado ganha teste de regressão | Entradas do log apontam a spec que protege |
| Afirmações de dispositivo são medidas | Appium valida limites/insets/bytes |
| Rótulos honestos acima de impressionantes | README, relatórios e ADRs dizem o que não roda |

## Mapa da documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) | Modelo de risco, pirâmide, determinismo, gates da CI, roadmap |
| [`docs/CASE_01_KERYGMA.md`](docs/CASE_01_KERYGMA.md) | Relatório do Case 01: escopo, camadas, evidência, limites |
| [`docs/CASE_03_HORTIFRUTI.md`](docs/CASE_03_HORTIFRUTI.md) | Relatório do Case 03: três camadas, evidência medida |
| [`docs/BUG_HUNTING_LOG.md`](docs/BUG_HUNTING_LOG.md) | Cada defeito: sintoma, causa raiz, correção, guarda |
| [`docs/adr/`](docs/adr/) | Quatro decisões, com as alternativas que perderam |

## Decisões (ADRs)

| ADR | Decisão |
| --- | --- |
| [0001](docs/adr/0001-npm-workspaces-and-test-kit.md) | npm workspaces com um `test-kit` testado em vez de helpers duplicados |
| [0002](docs/adr/0002-playwright-production-build.md) | Testar o build de produção e o service worker real, não um dev server |
| [0003](docs/adr/0003-mobile-automation-maestro-vs-appium.md) | Maestro para jornadas, Appium para invariantes nativos |
| [0004](docs/adr/0004-performance-k6-vs-jmeter.md) | k6 em vez de JMeter para o futuro caso de performance |

## Stack

| Ferramenta | Papel |
| --- | --- |
| [Playwright](https://playwright.dev) 1.66 | E2E de navegador, checagens de API, integração com axe |
| [TypeScript](https://www.typescriptlang.org) | Tipos estritos em page objects, fixtures e helpers |
| [Vitest](https://vitest.dev) | Testes unitários do test kit compartilhado |
| [Maestro](https://maestro.dev) | Jornadas mobile em YAML legível |
| [Appium](https://appium.io) + WebdriverIO 9 | Contextos nativos, medições de layout, artefatos de arquivo |
| [axe-core](https://github.com/dequelabs/axe-core) | Gate WCAG 2.1 A/AA |
| GitHub Actions + Pages | Gates rápidos, relatórios publicados, landing page |

## Privacidade e dados

- O app Hortifruti é privado. Este repositório contém **apenas testes, fixtures
  e ferramentas** — nenhum código do app, APK, keystore ou chave de licença.
- Todo usuário, produto e licença nas suítes é fictício e gerado pelas fixtures.
- Artefatos de dispositivo (`appium/artifacts/`, relatórios, traces, vídeos) são
  ignorados pelo git; caminho do emulador, APK e instalação do Appium vêm de
  variáveis de ambiente.

## Roadmap

| Caso | Foco | Por que é o próximo |
| --- | --- | --- |
| 02 | API REST + testes de contrato | Drift de schema e limites de auth são falhas comuns em produção |
| 04 | Performance (k6) | A mesma abordagem por risco aplicada a carga e orçamento de latência |
| — | Matriz mobile multi-dispositivo | Estender as provas de um aparelho para uma tabela de perfis |

Sugestões e correções são bem-vindas — abra uma issue com um cenário
reproduzível.

## Licença

[MIT](LICENSE). Os produtos sob teste mantêm suas próprias licenças; veja
[NOTICE](NOTICE).

<div align="center"><sub>Feito por <a href="https://github.com/saxons-kicks">@saxons-kicks</a> — testes são a documentação.</sub></div>
