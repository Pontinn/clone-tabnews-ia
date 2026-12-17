import { query } from "@/infra/database";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

// server_version vem como "X.Y (Debian ...)": só interessa a primeira parte.
const DATABASE_STATUS_QUERY = `
  SELECT
    split_part(current_setting('server_version'), ' ', 1) AS version,
    current_setting('max_connections')::int AS max_connections,
    (
      SELECT count(*)::int
      FROM pg_stat_activity
      WHERE datname = current_database()
    ) AS opened_connections
`;

export async function GET() {
  try {
    const { rows } = await query(DATABASE_STATUS_QUERY);

    return Response.json(
      {
        updated_at: new Date().toISOString(),
        dependencies: { database: rows[0] },
      },
      { headers: HEADERS },
    );
  } catch (error) {
    // O detalhe fica só no log, para não expor dados internos na resposta.
    console.error("Falha ao consultar o status do banco:", error);

    return Response.json(
      { error: "Não foi possível consultar o banco de dados." },
      { status: 503, headers: HEADERS },
    );
  }
}
