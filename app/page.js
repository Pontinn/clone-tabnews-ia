import Confetti from "./Confetti";

export const dynamic = "force-dynamic";

const TABNEWS_URL = "https://www.tabnews.com.br";
const CONTENTS_API_URL = `${TABNEWS_URL}/api/v1/contents?strategy=new&page=1&per_page=1`;

async function getTotalContents() {
  try {
    const response = await fetch(CONTENTS_API_URL, { cache: "no-store" });
    if (!response.ok) return null;

    const total = Number(response.headers.get("x-pagination-total-rows"));
    return Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

export default async function Home() {
  const totalContents = await getTotalContents();

  return (
    <main className="page">
      <Confetti />

      <span className="badge">Em construção</span>

      <p className="message">
        Estamos neste exato momento construindo o TabNews, um lugar na internet
        para quem trabalha com tecnologia e precisa consumir conteúdos com
        valor concreto.
      </p>

      <div className="stats">
        <strong className="stats-number">
          {totalContents === null
            ? "Indisponível"
            : totalContents.toLocaleString("pt-BR")}
        </strong>
        <span className="stats-label">conteúdos publicados no TabNews</span>
      </div>

      <a
        className="link"
        href={TABNEWS_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Acessar o site oficial do TabNews
      </a>
    </main>
  );
}
