import { loadPartyDetailServerData } from "@/lib/server-loaders";
import { PartyDetailClient } from "./party-detail-client";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function PartyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialData = await loadPartyDetailServerData(id);

  if (!initialData) {
    return (
      <div className="w-full rounded-xl border border-border bg-card p-10 text-center space-y-2">
        <div className="text-[14px] font-semibold text-foreground">Counterparty not found</div>
        <p className="text-[12px] text-muted-foreground">
          This counterparty record could not be located.
        </p>
        <Link href="/parties" className="text-[12px] font-medium text-primary hover:underline">
          ← Back to Counterparties
        </Link>
      </div>
    );
  }

  return <PartyDetailClient initialData={initialData} />;
}
