import { getSiteContent, listServices } from "@/db/repository";
import { DentalClinicSite } from "@/components/DentalClinicSite";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [content, services] = await Promise.all([
    getSiteContent(),
    listServices(),
  ]);

  return (
    <DentalClinicSite initialContent={content} initialServices={services} />
  );
}
