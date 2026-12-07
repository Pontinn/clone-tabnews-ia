const path = require("path");

// ESLint nos arquivos JS staged, no formato da documentação do Next.js.
const buildEslintCommand = (filenames) =>
  `eslint --fix ${filenames
    .map((f) => `"${path.relative(process.cwd(), f)}"`)
    .join(" ")}`;

module.exports = {
  // Os globs não se sobrepõem, para o ESLint e o Prettier não editarem o
  // mesmo arquivo ao mesmo tempo. Nos JS, o ESLint roda antes do Prettier.
  "*.{js,jsx,mjs,cjs}": [buildEslintCommand, "prettier --write"],
  "!(*.{js,jsx,mjs,cjs})": "prettier --ignore-unknown --write",
};
