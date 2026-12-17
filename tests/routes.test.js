import { expect, inject, test } from "vitest";

const baseUrl = inject("baseUrl");

test('a home retorna 200 e mostra "Em construção"', async () => {
  const response = await fetch(baseUrl);
  const html = await response.text();

  expect(response.status).toBe(200);
  // Procura dentro de um <span> porque o <title> contém o mesmo texto.
  expect(html).toMatch(/<span[^>]*>Em construção<\/span>/i);
});

test("um endereço que não existe retorna 404", async () => {
  const response = await fetch(`${baseUrl}/endereco-que-nao-existe`);

  expect(response.status).toBe(404);
});
