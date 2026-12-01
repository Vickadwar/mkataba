import { loadWorkflowsServerData } from "@/lib/server-loaders";
import { WorkflowsClient } from "./workflows-client";

export const dynamic = "force-dynamic";

export default async function WorkflowsPage() {
  const initialWorkflows = await loadWorkflowsServerData();
  return <WorkflowsClient initialWorkflows={initialWorkflows} />;
}
