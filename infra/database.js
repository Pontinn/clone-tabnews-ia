import { Pool } from "pg";

function getConnectionConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      // SSL com certificado verificado. Um sslmode na URL tem prioridade.
      ssl: true,
    };
  }

  return {
    host: process.env.POSTGRES_HOST,
    port: process.env.POSTGRES_PORT,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  };
}

// Criar o pool não abre conexão: isso só acontece na primeira consulta.
const pool = new Pool({
  ...getConnectionConfig(),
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
