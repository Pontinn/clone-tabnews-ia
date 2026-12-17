import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    // Faz o build, sobe o servidor antes dos testes e o desliga no fim.
    globalSetup: "./tests/global-setup.js",
    testTimeout: 15_000,
  },
});
