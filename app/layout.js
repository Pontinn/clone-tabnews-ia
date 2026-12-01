import "./globals.css";

export const metadata = {
  title: "TabNews - Em construção",
  description:
    "Estamos neste exato momento construindo o TabNews, um lugar na internet para quem trabalha com tecnologia.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
