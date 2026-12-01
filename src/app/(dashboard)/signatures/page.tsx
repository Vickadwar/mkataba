import { loadSignaturesServerData } from "@/lib/server-loaders";
import { SignaturesClient } from "./signatures-client";

export const dynamic = "force-dynamic";

export default async function SignaturesPage() {
  const initialEnvelopes = await loadSignaturesServerData();
  return <SignaturesClient initialEnvelopes={initialEnvelopes} />;
}
