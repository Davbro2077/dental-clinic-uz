import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Админ-панель — ORIS ATELIER",
  description:
    "Управление контентом стоматологии, прайсом в узбекских сумах, базой знаний AI-координатора и записями на приём.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
