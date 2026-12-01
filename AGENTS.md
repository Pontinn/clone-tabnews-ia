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
- Gerenciador de pacotes: **npm**. O `package-lock.json` é a fonte da verdade das versões instaladas.

## Estrutura de arquivos

```
.
├── AGENTS.md          # Este arquivo
├── CLAUDE.md          # Importa o AGENTS.md (@AGENTS.md) para o Claude Code
├── README.md          # Apresentação do projeto e como rodar
├── package.json       # Dependências e scripts npm
├── package-lock.json  # Versões travadas das dependências
├── next.config.js     # Config do Next.js (experimental.inlineCss: CSS inline no <head>)
├── .gitignore         # Ignora node_modules/, .next/, out/, *.log, .env*
├── skills-lock.json   # Skills instaladas no projeto (origem e commit)
├── .agents/skills/    # Skills do projeto (ver seção "Skills do projeto")
├── .claude/skills/    # As mesmas skills, no caminho lido pelo Claude Code
└── app/
    ├── layout.js      # Layout raiz: <html lang="pt-BR">, metadata (title/description), importa globals.css
    ├── globals.css    # Estilos globais
    ├── page.js        # Rota "/" (Server Component)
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

### `next.config.js`

- `experimental.inlineCss: true`: o CSS global é pequeno, então vai inline no `<head>` em vez de um `<link>` bloqueante. Só tem efeito no build de produção. Se o CSS crescer muito, reavaliar.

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

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências |
| `npm run dev` | Servidor de desenvolvimento (porta 3000 por padrão) |
| `npm run build` | Build de produção |
| `npm run start` | Sobe o build de produção (porta 3000 por padrão; use `-- -p <porta>` para trocar) |

## Convenções

- **Server x Client:** componentes são Server Components por padrão. `"use client"` só onde o código precisa do navegador (`window`, eventos, canvas, estado de interação).
- **Dados que precisam estar sempre atualizados:** buscar no servidor com `cache: "no-store"` e marcar a rota como dinâmica.
- **Falhas de API externa:** tratar o erro e mostrar um fallback, sem derrubar a página.
- **Idioma:** todo texto visível ao usuário é em português do Brasil.
- **Escrita:** não usar travessão (em dash) em código, textos, comentários ou documentação. Usar ponto, vírgula, dois-pontos, parênteses ou hífen simples.
- **Este arquivo:** ao mudar estrutura, comportamento, convenções ou comandos, atualizar o `AGENTS.md` na mesma alteração. Não registrar aqui informações temporárias (versões exatas, números vindos da API, datas, tarefas em andamento, estado provisório do projeto).
