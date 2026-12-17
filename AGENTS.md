# AGENTS.md

Guia para agentes de IA e pessoas que trabalham neste repositório.

## O que é o projeto

Este repositório é o **TabNews**: um lugar na internet para quem trabalha com tecnologia e precisa consumir conteúdos com valor concreto.

## Stack

- **Next.js** com **App Router** (pasta `app/`). Sem `pages/`.
- **React** e **React DOM**.
- **JavaScript** (arquivos `.js`), sem TypeScript.
- **CSS global** em `app/globals.css`.
- **react-confetti** para animação de confete.
- **ESLint** (flat config) com `eslint-config-next/core-web-vitals`, e `@vitest/eslint-plugin` nos testes, rodado pela CLI do ESLint.
- **Prettier** para formatação, com a configuração padrão (sem opções customizadas).
- **Husky** + **lint-staged**: hook de pre-commit que roda o ESLint e o Prettier nos arquivos staged.
- **Vitest** para testes automatizados, rodados contra o build de produção.
- **PostgreSQL** como banco de dados local, rodando no **Docker** (Docker Compose), acessado com o driver **pg**.
- Gerenciador de pacotes: **npm**. O `package-lock.json` é a fonte da verdade das versões instaladas.

## Estrutura de arquivos

```
.
├── AGENTS.md          # Este arquivo
├── CLAUDE.md          # Importa o AGENTS.md (@AGENTS.md) para o Claude Code
├── README.md          # Apresentação do projeto e como rodar
├── package.json       # Dependências e scripts npm
├── package-lock.json  # Versões travadas das dependências
├── compose.yaml       # Docker Compose: Postgres local de desenvolvimento
├── .env.development   # Credenciais do banco local (versionado, só valores de desenvolvimento)
├── next.config.js     # Config do Next.js (experimental.inlineCss: CSS inline no <head>)
├── jsconfig.json      # Alias de import: @/ aponta para a raiz do projeto
├── eslint.config.mjs  # Config do ESLint (flat config, regras do Next.js e do Vitest + eslint-config-prettier)
├── vitest.config.mjs  # Config do Vitest (testes em tests/, setup global)
├── .prettierrc.json   # Config do Prettier (vazia: usa os padrões)
├── .prettierignore    # Arquivos que o Prettier não formata
├── .gitattributes     # Força fim de linha LF
├── .lintstagedrc.js   # Config do lint-staged (ESLint e Prettier nos arquivos staged)
├── .husky/
│   └── pre-commit     # Hook do Git: roda o lint-staged antes de cada commit
├── .github/
│   └── workflows/
│       ├── linting.yml # CI: ESLint e Prettier em cada pull request
│       └── tests.yml   # CI: banco, build e testes (npm test) em cada pull request
├── .gitignore         # Ignora node_modules/, .next/, out/, *.log, .env* (menos .env.development)
├── skills-lock.json   # Skills instaladas no projeto (origem e commit)
├── .agents/skills/    # Skills do projeto (ver seção "Skills do projeto")
├── .claude/skills/    # As mesmas skills, no caminho lido pelo Claude Code
├── infra/
│   └── database.js    # Pool de conexões com o Postgres e a função query()
├── tests/
│   ├── global-setup.js # Sobe o banco, faz o build, sobe o servidor e o desliga no fim
│   ├── routes.test.js  # Testes E2E da home (200) e de endereço inexistente (404)
│   └── api/v1/
│       └── status.test.js # Testes E2E da rota /api/v1/status
└── app/
    ├── layout.js      # Layout raiz: <html lang="pt-BR">, metadata (title/description), importa globals.css
    ├── globals.css    # Estilos globais
    ├── page.js        # Rota "/" (Server Component)
    ├── api/v1/status/
    │   └── route.js   # Rota GET /api/v1/status (data e hora, dados do banco)
    └── Confetti.js    # Client Component que renderiza o react-confetti em tela cheia
```

## Skills do projeto

Antes de começar uma tarefa, verifique se alguma skill em `.agents/skills/` (ou `.claude/skills/`) cobre o assunto e siga as regras dela. A lista instalada fica em `skills-lock.json`.

- **`vercel-react-best-practices`**: regras de performance para React e Next.js. **Obrigatória** ao escrever ou revisar componentes, páginas, busca de dados, tamanho de bundle ou qualquer otimização de performance. O índice das regras está no `SKILL.md` e cada regra tem um arquivo em `rules/`.

## Como cada parte funciona

### `app/page.js`

- Server Component da rota `/`. Mostra a mensagem do TabNews, o total de conteúdos publicados e um link para o site oficial (`https://www.tabnews.com.br`), e renderiza o `<Confetti />`.
- `export const dynamic = "force-dynamic"` faz a rota ser renderizada no servidor a cada requisição, para o total de conteúdos ser sempre o atual.
- `getTotalContents()` consulta a API pública do TabNews com `cache: "no-store"` e timeout (`AbortSignal.timeout`). Se a API falhar ou estourar o tempo, retorna `null` e a página mostra "Indisponível" no lugar do número.
- O número é renderizado pelo componente `TotalContents` dentro de um `<Suspense>`: o resto da página é enviado na hora (streaming) e o número chega quando a API responder. O fallback fica dentro do mesmo `.stats-number` para não causar layout shift.

### `app/api/v1/status/route.js`

- `GET /api/v1/status` responde 200 com:
  - `updated_at`: data e hora atuais, em ISO 8601 (UTC).
  - `dependencies.database.version`: versão do Postgres.
  - `dependencies.database.max_connections`: máximo de conexões do servidor Postgres.
  - `dependencies.database.opened_connections`: conexões abertas no banco da aplicação, incluindo a da própria rota.
- Se o banco não responder, retorna 503 com uma mensagem genérica em `error`. O detalhe vai só para o log do servidor.

### `infra/database.js`

- Todo acesso da aplicação ao banco passa pela função `query(text, values)`. Valores externos vão sempre em `values` (`$1`, `$2`), nunca concatenados no SQL.
- Usa um `Pool` do `pg`, com timeout de conexão e de consulta. A conexão vem de:
  1. `DATABASE_URL`, se existir (bancos hospedados, como o Neon no Preview da Vercel). Exige SSL com certificado verificado; um `sslmode` na própria URL tem prioridade (`sslmode=disable` desliga o SSL).
  2. Variáveis `POSTGRES_*`, sem SSL (Postgres local).
- A `DATABASE_URL` contém senha: fica só no painel da hospedagem ou em um `.env.local`, nunca no `.env.development`.

### `next.config.js`

- `experimental.inlineCss: true`: o CSS global é pequeno, então vai inline no `<head>` em vez de um `<link>` bloqueante. Só tem efeito no build de produção. Se o CSS crescer muito, reavaliar.

### `eslint.config.mjs`

- Segue a documentação oficial do Next.js: espalha o `eslint-config-next/core-web-vitals` (regras do Next, React e React Hooks, com as que afetam Core Web Vitals como erro) e repete os ignores padrão (`.next/**`, `out/**`, `build/**`, `next-env.d.ts`) com `globalIgnores`.
- Aplica a configuração `recommended` do `@vitest/eslint-plugin` (plugin oficial do Vitest) só em `tests/**/*.test.js`. Pega, por exemplo, teste sem `expect`, `test.only` esquecido e títulos repetidos. Se o padrão dos arquivos de teste mudar no `vitest.config.mjs`, mudar aqui também.
- Inclui o `eslint-config-prettier/flat` depois das regras do Next e do Vitest, como recomenda a documentação do Next: desliga as regras de formatação do ESLint que conflitariam com o Prettier. O ESLint cuida da qualidade do código; o Prettier, da formatação.
- Desde o Next.js 16 o `next lint` não existe mais: o lint roda direto pela CLI do ESLint (`npm run lint`).
- O `eslint-config-next` deve ficar na mesma versão do `next`. Ao atualizar um, atualizar o outro.
- Com ESLint 10, o npm mostra avisos `ERESOLVE overriding peer dependency` na instalação: alguns plugins incluídos ainda não declaram o ESLint 10 como peer. É esperado e está descrito na documentação do Next.

### Prettier (`.prettierrc.json`, `.prettierignore`, `.gitattributes`)

- O `.prettierrc.json` é vazio de propósito: vale o padrão do Prettier (aspas duplas, ponto e vírgula, 80 colunas, fim de linha LF). Ele existe para editores e ferramentas saberem que o projeto usa Prettier.
- O Prettier já ignora o que está no `.gitignore` (`node_modules/`, `.next/` etc.). O `.prettierignore` acrescenta arquivos gerados por ferramentas (`package-lock.json`, `skills-lock.json`) e as skills de terceiros (`.agents/`, `.claude/`), que não devem ser reformatadas.
- O `prettier` fica com versão exata no `package.json` (recomendação do Prettier: versões novas podem mudar a formatação).
- O `.gitattributes` força LF no repositório e na cópia de trabalho. Sem ele, o Git no Windows com `core.autocrlf` ligado troca para CRLF e o `npm run format:check` falha.

### Hook de pre-commit (`.husky/`, `.lintstagedrc.js`)

- O script `prepare` (`"prepare": "husky"`) roda sozinho no `npm install` e aponta o `core.hooksPath` do Git para `.husky/_`. A pasta `.husky/_` é gerada pelo Husky e já vem com o próprio `.gitignore`: não versionar.
- O `.husky/pre-commit` só chama `npx lint-staged`, que roda as tarefas apenas nos arquivos staged:
  - JS (`*.{js,jsx,mjs,cjs}`): `eslint --fix` (no formato da documentação do Next.js) e, se passar, `prettier --write`.
  - Demais arquivos: `prettier --ignore-unknown --write` (tipos que o Prettier não conhece são ignorados).
- Os dois globs não se sobrepõem de propósito: a documentação do lint-staged avisa que globs sobrepostos com tarefas que editam arquivos causam _race condition_.
- O que o ESLint e o Prettier corrigem sozinhos entra no commit. Erro de lint que o `--fix` não resolve, ou arquivo que o Prettier não consegue ler (erro de sintaxe), aborta o commit. Arquivos no `.prettierignore` continuam ignorados.
- Pular o hook numa emergência: `git commit -n` (ou `--no-verify`). Para não instalar os hooks (CI, Docker), defina `HUSKY=0`.

### CI (`.github/workflows/`)

- Os workflows rodam em todo `pull_request`, com os jobs em paralelo: **ESLint** (`npm run lint`) e **Prettier** (`npm run format:check`) no `linting.yml`, e **Vitest** (`npm test`, que já sobe o banco e faz o build) no `tests.yml`. Se qualquer um falhar, o check do PR fica vermelho.
- Cada job faz `actions/checkout`, `actions/setup-node` (Node `lts/*`, cache do npm) e `npm ci`.
- `HUSKY=0` evita instalar os hooks do Git no CI. `permissions: contents: read` limita o token ao mínimo, e o `concurrency` cancela a execução anterior quando chega um novo push no mesmo PR.
- Ao atualizar as actions, usar a versão major mais recente de cada uma.

### Testes (`vitest.config.mjs`, `tests/`)

- **Regra: toda rota (página ou API) precisa de pelo menos um teste E2E**, criado na mesma alteração que cria a rota. O teste faz requisições HTTP ao servidor de verdade e, se a rota usa o banco, ao Postgres de verdade. Não usar mocks do servidor nem do banco, nem importar o handler da rota direto no teste.
- `npm test` faz tudo: o `tests/global-setup.js` sobe o Postgres com o Docker Compose (o Docker precisa estar aberto), roda o `next build`, sobe o `next start` em uma porta livre, espera responder e, no fim, desliga o servidor (também quando um teste falha). Se o build falhar, o comando falha sem rodar os testes.
- O setup passa o endereço do servidor aos testes com `provide`; os testes leem com `inject("baseUrl")`.
- O Next é chamado direto pelo Node, sem `npm` nem shell no meio, para o `kill()` atingir o próprio servidor, inclusive no Windows.
- `NODE_ENV=production` é definido para o build e o servidor, porque o Vitest usa `NODE_ENV=test`.
- O setup carrega o `.env.development`, e o servidor e os testes herdam as credenciais. O banco é o mesmo do desenvolvimento e continua ligado no fim. A `DATABASE_URL` é esvaziada para o servidor dos testes, que assim nunca usa um banco remoto.
- Novos testes ficam em `tests/` com o nome `*.test.js`. Os de API seguem o caminho da rota (`tests/api/v1/status.test.js` testa `/api/v1/status`).
- O build dos testes escreve na mesma `.next/` do `npm run build`: não rodar junto com um `npm run start`.

### Banco de dados local (`compose.yaml`, `.env.development`)

- O serviço `database` roda o Postgres com a versão exata na tag da imagem. A porta só é publicada em `127.0.0.1`.
- As credenciais ficam no `.env.development`, lido pelo container (`env_file`) e carregado automaticamente pelo `next dev`. O `next build` e o `next start` não leem esse arquivo: para usar o banco com o `npm run start`, defina a `DATABASE_URL` ou as variáveis `POSTGRES_*` no ambiente.
- O `.env.development` é versionado: é a exceção (`!.env.development`) à regra `.env*` do `.gitignore`. Só pode ter valores do ambiente local, nunca segredos reais. Segredos vão em arquivos como o `.env.local`, que continuam ignorados.
- A porta do host é fixa no `compose.yaml`: se mudar, ajustar também o `POSTGRES_PORT`.
- Os dados ficam no volume `postgres-data`, montado em `/var/lib/postgresql` (caminho usado pela imagem a partir do Postgres 18, sem `/data`).
- `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB` só valem na primeira inicialização, com o volume vazio. Mudar o arquivo depois não altera um banco que já existe.

### `app/Confetti.js`

- Client Component (`"use client"`), porque usa `window` e desenha em `<canvas>`.
- O `react-confetti` é carregado com `next/dynamic` e `ssr: false`: como é decorativo, fica fora do bundle inicial e baixa depois da hidratação.
- Acompanha o tamanho da janela (evento `resize`, com `startTransition` por ser atualização não urgente) e retorna `null` até conhecê-lo.
- `recycle={false}`: o confete cai uma vez por carregamento. O canvas usa `position: fixed` e `pointerEvents: "none"`, então não bloqueia cliques.

### `app/layout.js`

- Define `lang="pt-BR"`, a `metadata` e importa `globals.css`.

## API pública do TabNews

- Base: `https://www.tabnews.com.br/api/v1`.
- Listagem de conteúdos: `GET /contents?strategy=new&page=<n>&per_page=<n>`.
- O **total de conteúdos** não vem no corpo da resposta. Vem no header HTTP **`x-pagination-total-rows`**. Para obter só o total, use `per_page=1` e leia o header.
- A paginação também é informada no header `link` (`rel="first"`, `"next"`, `"last"`).

## Comandos

| Comando                | O que faz                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `npm install`          | Instala as dependências                                                                   |
| `npm run dev`          | Servidor de desenvolvimento (porta 3000 por padrão)                                       |
| `npm run build`        | Build de produção                                                                         |
| `npm run start`        | Sobe o build de produção (porta 3000 por padrão; use `-- -p <porta>` para trocar)         |
| `npm test`             | Sobe o banco, faz o build, sobe o servidor, roda os testes e desliga o servidor           |
| `npm run lint`         | Roda o ESLint em todo o projeto                                                           |
| `npm run format`       | Formata todos os arquivos com o Prettier                                                  |
| `npm run prepare`      | Instala os hooks do Husky (roda sozinho no `npm install`)                                 |
| `npm run format:check` | Só confere a formatação, sem alterar nada (falha se algum arquivo estiver fora do padrão) |

Banco de dados local (Docker Compose):

| Comando                       | O que faz                                               |
| ----------------------------- | ------------------------------------------------------- |
| `docker compose up -d --wait` | Sobe o Postgres e espera ficar pronto                   |
| `docker compose down`         | Desliga o Postgres e mantém os dados                    |
| `docker compose down -v`      | Desliga o Postgres e **apaga todos os dados** do volume |

## Convenções

- **Testes:** toda rota precisa de um teste E2E, que acessa o servidor e o banco de verdade (ver "Testes").
- **Server x Client:** componentes são Server Components por padrão. `"use client"` só onde o código precisa do navegador (`window`, eventos, canvas, estado de interação).
- **Dados que precisam estar sempre atualizados:** buscar no servidor com `cache: "no-store"` e marcar a rota como dinâmica.
- **Falhas de API externa:** tratar o erro e mostrar um fallback, sem derrubar a página.
- **Idioma:** todo texto visível ao usuário é em português do Brasil.
- **Escrita:** não usar travessão (em dash) em código, textos, comentários ou documentação. Usar ponto, vírgula, dois-pontos, parênteses ou hífen simples.
- **Este arquivo:** ao mudar estrutura, comportamento, convenções ou comandos, atualizar o `AGENTS.md` na mesma alteração. Não registrar aqui informações temporárias (versões exatas, números vindos da API, datas, tarefas em andamento, estado provisório do projeto).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
