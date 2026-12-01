/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // O CSS global é pequeno: inline no <head> evita uma requisição bloqueante.
    inlineCss: true,
  },
};

module.exports = nextConfig;
