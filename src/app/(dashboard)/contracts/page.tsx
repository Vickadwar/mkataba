import { loadContractsServerData } from "@/lib/server-loaders";
import { ContractsClient } from "./contracts-client";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  const initialData = await loadContractsServerData();
  return <ContractsClient initialData={initialData} />;
}
