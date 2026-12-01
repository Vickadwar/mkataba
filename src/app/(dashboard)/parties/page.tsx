import { loadPartiesServerData } from "@/lib/server-loaders";
import { PartiesClient } from "./parties-client";

export const dynamic = "force-dynamic";

export default async function PartiesPage() {
  const initialData = await loadPartiesServerData();
  return <PartiesClient initialData={initialData} />;
}
