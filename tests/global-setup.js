import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const NEXT_BIN = createRequire(import.meta.url).resolve("next/dist/bin/next");
const START_TIMEOUT_MS = 30_000;

// Chama o Next direto pelo Node, sem npm ou shell no meio: assim o kill()
// atinge o próprio servidor, inclusive no Windows.
function runNext(...args) {
  return spawn(process.execPath, [NEXT_BIN, ...args], {
    stdio: "inherit",
    // O Vitest define NODE_ENV=test, que não vale para build e start.
    // DATABASE_URL vazia: os testes usam sempre o banco local, mesmo que exista
    // uma no ambiente ou em um .env.local (o Next não sobrescreve a vazia).
    env: { ...process.env, NODE_ENV: "production", DATABASE_URL: "" },
  });
}

// Sobe o Postgres do compose.yaml e espera ficar pronto. Se já estiver no ar,
// não faz nada. Continua ligado no fim, porque é o mesmo banco do npm run dev.
async function startDatabase() {
  const docker = spawn("docker", ["compose", "up", "-d", "--wait"], {
    stdio: "inherit",
  });
  const [code] = await once(docker, "exit");
  if (code !== 0) {
    throw new Error(
      `O banco não subiu (código ${code}). O Docker está aberto?`,
    );
  }
}

async function build() {
  const [code] = await once(runNext("build"), "exit");
  if (code !== 0) throw new Error(`next build falhou (código ${code})`);
}

// Porta livre escolhida pelo sistema, para não conflitar com o npm run dev.
async function getFreePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  server.close();
  await once(server, "close");
  return port;
}

const hasExited = (child) =>
  child.exitCode !== null || child.signalCode !== null;

async function waitUntilReady(server, url) {
  const deadline = Date.now() + START_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (hasExited(server)) {
      throw new Error("O servidor encerrou antes de ficar pronto");
    }
    try {
      // Qualquer resposta HTTP serve: o status é verificado nos testes.
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      await response.body?.cancel();
      return;
    } catch {
      await sleep(200);
    }
  }

  throw new Error(`O servidor não respondeu em ${START_TIMEOUT_MS} ms`);
}

export default async function setup(project) {
  // O next start não lê o .env.development: o servidor e os testes herdam daqui.
  process.loadEnvFile(".env.development");

  await startDatabase();
  await build();

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const server = runNext("start", "-H", "127.0.0.1", "-p", String(port));

  // Garantia extra: se o Vitest sair sem chamar o teardown, o servidor cai.
  const killServer = () => server.kill();
  process.once("exit", killServer);

  async function teardown() {
    if (!hasExited(server)) {
      const exited = once(server, "exit");
      server.kill();
      await exited;
    }
    process.off("exit", killServer);
  }

  try {
    await waitUntilReady(server, baseUrl);
  } catch (error) {
    await teardown();
    throw error;
  }

  project.provide("baseUrl", baseUrl);
  return teardown;
}
