import type { Metadata } from "next";
import { getSiteContent, listServices } from "@/db/repository";
import { TelegramMiniApp } from "@/components/TelegramMiniApp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ORIS ATELIER — Telegram Mini App",
  description:
    "Быстрая запись в стоматологию в Ташкенте, прайс в узбекских сумах и AI-координатор прямо в Telegram.",
};

export default async function TelegramMiniAppPage() {
  const [content, services] = await Promise.all([
    getSiteContent(),
    listServices(),
  ]);

  return <TelegramMiniApp content={content} services={services} />;
}
