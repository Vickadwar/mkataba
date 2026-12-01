import { loadOrganizationServerData } from "@/lib/server-loaders";
import { SubsidiariesClient } from "./subsidiaries-client";

export const dynamic = "force-dynamic";

export default async function SubsidiariesDirectoryPage() {
  const initialData = await loadOrganizationServerData();
  return <SubsidiariesClient initialData={initialData} />;
}
