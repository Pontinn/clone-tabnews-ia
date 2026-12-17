import { Pool } from "pg";

// Criar o pool não abre conexão: isso só acontece na primeira consulta.
const pool = new Pool({
  host: process.env.POSTGRES_HOST,
  port: process.env.POSTGRES_PORT,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  connectionTimeoutMillis: 3_000,
  query_timeout: 5_000,
});

// Sem este listener, a queda de uma conexão ociosa derrubaria o servidor.
pool.on("error", (error) => {
  console.error("Conexão ociosa com o banco encerrada:", error);
});

export function query(text, values) {
  return pool.query(text, values);
}
