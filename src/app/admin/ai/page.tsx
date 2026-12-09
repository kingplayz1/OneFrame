import { auth } from "@/auth";
import AIAdminClient from "./AIAdminClient";
import { redirect } from "next/navigation";

export default async function AIPage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  return <AIAdminClient
    initialStats={{ projectsCreated: 12, invoicesGenerated: 47, repliesGenerated: 156, clientsAssisted: 89 }}
    activeAgents={[
      { id: "1", name: "Copy Agent", status: "Active", lastRun: "2 min ago", successRate: "94%" },
      { id: "2", name: "Proposal Agent", status: "Active", lastRun: "15 min ago", successRate: "89%" },
      { id: "3", name: "SEO Agent", status: "Idle", lastRun: "2h ago", successRate: "97%" },
    ]}
  />;
}