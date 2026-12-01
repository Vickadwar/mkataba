import { loadUsersServerData } from "@/lib/server-loaders";
import { UsersClient } from "./users-client";

export const dynamic = "force-dynamic";

export default async function UsersRolesPage() {
  const initialUsers = await loadUsersServerData();
  return <UsersClient initialUsers={initialUsers} />;
}
