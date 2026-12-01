import { loadCalendarServerData } from "@/lib/server-loaders";
import { CalendarClient } from "./calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const initialData = await loadCalendarServerData();
  return <CalendarClient initialData={initialData} />;
}
