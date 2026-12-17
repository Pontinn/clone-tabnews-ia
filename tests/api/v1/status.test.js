import { Client } from "pg";
import { afterEach, expect, inject, test } from "vitest";

const statusUrl = `${inject("baseUrl")}/api/v1/status`;
const clients = [];

// Conexão própria do teste, para conferir a resposta direto no banco.
async function connect() {
  const client = new Client({
    host: process.env.POSTGRES_HOST,
    port: process.env.POSTGRES_PORT,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  });
  clients.push(client);
  await client.connect();
  return client;
}

async function getStatus() {
  const response = await fetch(statusUrl);
  expect(response.status).toBe(200);
  return response.json();
}

afterEach(async () => {
  await Promise.all(clients.splice(0).map((client) => client.end()));
});

test("GET /api/v1/status retorna a data e a hora atuais", async () => {
  const before = Date.now();
  const { updated_at } = await getStatus();
  const after = Date.now();

  expect(new Date(updated_at).toISOString()).toBe(updated_at);
  expect(Date.parse(updated_at)).toBeGreaterThanOrEqual(before);
  expect(Date.parse(updated_at)).toBeLessThanOrEqual(after);
});

test("GET /api/v1/status retorna a versão e o máximo de conexões do banco", async () => {
  const client = await connect();
  const version = await client.query("SHOW server_version");
  const maxConnections = await client.query("SHOW max_connections");

  const { database } = (await getStatus()).dependencies;

  expect(database.version).toBe(version.rows[0].server_version.split(" ")[0]);
  expect(database.max_connections).toBe(
    Number(maxConnections.rows[0].max_connections),
  );
});

test("GET /api/v1/status conta as conexões abertas no banco", async () => {
  const before = (await getStatus()).dependencies.database.opened_connections;
  await Promise.all([connect(), connect(), connect()]);
  const after = (await getStatus()).dependencies.database.opened_connections;

  // No mínimo a conexão da própria rota.
  expect(before).toBeGreaterThanOrEqual(1);
  // "No mínimo" porque outro processo, como o npm run dev, pode usar o banco.
  expect(after).toBeGreaterThanOrEqual(before + 3);
});

test("GET /api/v1/status responde à requisição", async () => {
  await fetch(statusUrl);
});
