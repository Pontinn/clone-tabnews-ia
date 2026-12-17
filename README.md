# TabNews

Estamos reconstruindo o [TabNews](https://www.tabnews.com.br), um lugar na internet para quem trabalha com tecnologia e precisa consumir conteúdos com valor concreto.

O projeto está no começo e vai ganhar funcionalidades aos poucos.

## Como rodar

Você precisa do Node.js e do Docker. As credenciais do banco local já vêm no `.env.development`.

Instale as dependências, suba o banco e rode o projeto:

```bash
npm install
docker compose up -d --wait
npm run dev
```

Depois acesse `http://localhost:3000`.
