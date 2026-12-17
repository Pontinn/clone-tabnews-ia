import { Suspense } from "react";
import Confetti from "./Confetti";

export const dynamic = "force-dynamic";

const TABNEWS_URL = "https://www.tabnews.com.br";
const CONTENTS_API_URL = `${TABNEWS_URL}/api/v1/contents?strategy=new&page=1&per_page=1`;
const API_TIMEOUT_MS = 3000;

async function getTotalContents() {
  try {
    const response = await fetch(CONTENTS_API_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!response.ok) return null;

    const total = Number(response.headers.get("x-pagination-total-rows"));
    return Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

async function TotalContents() {
  const totalContents = await getTotalContents();

  return totalContents === null
    ? "Indisponível"
    : totalContents.toLocaleString("pt-BR");
}

export default function Home() {
  throw new Error("Erro proposital para testar o CI");

  return (
    <main className="page">
      <Confetti />

      <span className="badge">Em construção</span>

      <p className="message">
        Estamos neste exato momento construindo o TabNews, um lugar na internet
        para quem trabalha com tecnologia e precisa consumir conteúdos com valor
        concreto.
      </p>

      <div className="stats">
        <strong className="stats-number">
          <Suspense fallback="...">
            <TotalContents />
          </Suspense>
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
