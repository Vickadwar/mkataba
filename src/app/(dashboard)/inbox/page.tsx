import { loadInboxServerData } from "@/lib/server-loaders";
import { InboxClient } from "./inbox-client";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const initialItems = await loadInboxServerData();
  return <InboxClient initialItems={initialItems} />;
}
