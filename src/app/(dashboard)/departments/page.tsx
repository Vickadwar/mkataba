import { loadOrganizationServerData } from "@/lib/server-loaders";
import { DepartmentsClient } from "./departments-client";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const initialData = await loadOrganizationServerData();
  return <DepartmentsClient initialData={initialData} />;
}
