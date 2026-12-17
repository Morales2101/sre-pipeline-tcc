# Pipeline de Build e Deploy · Trabalho Final de SRE / DevSecOps

Este repositório é a entrega do trabalho final da disciplina de SRE. O objetivo é **criar um pipeline de build e deploy de uma aplicação** que atenda aos critérios:

| Critério do trabalho | Como foi atendido |
|---|---|
| Mínimo de 3 steps | O pipeline tem **4 etapas encadeadas**: Lint e testes → Análise de segurança → Build da imagem Docker → Deploy |
| Entregar repositório Git | Este repositório, com o código, o `Dockerfile` e o workflow em `.github/workflows/pipeline.yml` |
| A aplicação precisa ter front end | Aplicação web de **Lista de Tarefas** (HTML, CSS e JavaScript) |

## A aplicação

Uma lista de tarefas simples: adicionar, concluir, remover e limpar tarefas concluídas. Os dados ficam no `localStorage` do navegador.

- **Front-end:** `public/` (HTML, CSS e JavaScript puro)
- **Regras de negócio:** `src/tasks.js` (funções puras, usadas pelo navegador e pelos testes)
- **Servidor:** `src/server.js`, um servidor HTTP em Node.js **sem dependências externas**, que entrega o front-end e expõe:
  - `GET /health` para health check (usado pelo Docker e pelo pipeline)
  - `GET /version` com a versão (commit) que está rodando
  - Cabeçalhos de segurança (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) e proteção contra *path traversal*

## O pipeline (GitHub Actions)

Arquivo: [`.github/workflows/pipeline.yml`](.github/workflows/pipeline.yml). Roda a cada push e pull request na `main` (e manualmente pela aba **Actions**). Cada etapa só começa se a anterior passou.

```
┌──────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│ 1. Lint e testes │──▶│ 2. Análise de        │──▶│ 3. Build da imagem   │──▶│ 4. Deploy            │
│  ESLint          │   │    segurança         │   │  docker build        │   │  GitHub Pages        │
│  node --test     │   │  npm audit           │   │  smoke test /health  │   │  verificação         │
│                  │   │  Trivy (deps,        │   │  Trivy na imagem     │   │  pós-deploy          │
│                  │   │  segredos, IaC)      │   │  push para o GHCR    │   │                      │
└──────────────────┘   └──────────────────────┘   └──────────────────────┘   └──────────────────────┘
```

1. **Lint e testes:** instala as dependências com `npm ci`, roda o ESLint e os testes automatizados (unitários das regras de negócio e de integração do servidor HTTP).
2. **Análise de segurança (DevSecOps):** `npm audit` procura vulnerabilidades conhecidas nas dependências, e o **Trivy** varre o repositório atrás de vulnerabilidades, **segredos expostos** (chaves, tokens) e erros de configuração no `Dockerfile`. O pipeline falha se encontrar algo de severidade alta ou crítica.
3. **Build:** gera a imagem Docker, sobe um container e faz um **teste de fumaça** no `/health`, roda o Trivy de novo **na imagem pronta** e, se estiver tudo certo, publica a imagem no **GitHub Container Registry** (`ghcr.io`) com a tag do commit e `latest`.
4. **Deploy:** gera a versão estática do front-end e publica no **GitHub Pages**. Depois do deploy, o pipeline acessa a URL publicada para confirmar que a aplicação está no ar.

Em pull requests, as etapas 1 a 3 rodam como validação, mas nada é publicado.

### Boas práticas de SRE / DevSecOps aplicadas

- **Shift-left security:** segurança verificada antes de qualquer build ou deploy.
- **Menor privilégio:** o token do workflow tem só leitura por padrão; cada job pede apenas a permissão de que precisa (`packages: write`, `pages: write`).
- **Actions fixadas por SHA do commit**, protegendo contra ataques de cadeia de suprimentos (como o comprometimento das tags do `trivy-action` em março de 2026).
- **Container endurecido:** imagem Alpine, usuário não-root, npm/yarn removidos da imagem final, `HEALTHCHECK` configurado.
- **Rastreabilidade:** a imagem e o site carregam o SHA do commit (visível no rodapé da página e em `/version`).
- **Verificação automática** após o build (smoke test) e após o deploy.

## Como rodar localmente

Pré-requisito: Node.js 20 ou superior.

```bash
npm ci          # instala as dependências de desenvolvimento (ESLint)
npm run lint    # lint
npm test        # testes
npm start       # abre em http://localhost:3000
```

Com Docker:

```bash
docker build -t lista-tarefas .
docker run -p 3000:3000 lista-tarefas
# acesse http://localhost:3000 e http://localhost:3000/health
```

Ou usando a imagem publicada pelo pipeline:

```bash
docker run -p 3000:3000 ghcr.io/morales2101/sre-pipeline-tcc:latest
```

## Configuração necessária no GitHub (uma vez só)

1. O repositório precisa ser **público** para usar o GitHub Pages no plano gratuito.
2. Em **Settings → Pages**, em *Build and deployment → Source*, selecione **GitHub Actions**.

## Estrutura

```
.
├── .github/workflows/pipeline.yml   # pipeline CI/CD
├── Dockerfile                       # imagem da aplicação
├── public/                          # front-end (HTML, CSS, JS)
├── src/
│   ├── server.js                    # servidor HTTP + /health e /version
│   └── tasks.js                     # regras de negócio
├── scripts/build-static.js          # gera o site estático para o Pages
└── tests/                           # testes automatizados
```
