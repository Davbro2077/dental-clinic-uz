import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title:
    "ORIS ATELIER — Стоматология и эстетика улыбки в Ташкенте | Микроскоп, Виниры, Имплантация",
  description:
    "Цифровая стоматология в Ташкенте. Прозрачный прайс в узбекских сумах, лечение под микроскопом Carl Zeiss, виниры IPS e.max, имплантация и AI-координатор.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Onest:wght@400;500;600;700&family=Unbounded:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#EDF2F0] text-[#102420] antialiased selection:bg-[#0D8A72] selection:text-white">
        {children}
      </body>
    </html>
  );
}
