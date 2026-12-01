import { loadOverviewServerData } from "@/lib/server-loaders";
import { OverviewClient } from "./overview-client";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const initialData = await loadOverviewServerData();
  return <OverviewClient initialData={initialData} />;
}
