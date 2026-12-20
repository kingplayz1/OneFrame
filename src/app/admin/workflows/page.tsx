import { auth, prisma } from "@/auth";
import WorkflowsAdminClient from "./WorkflowsAdminClient";
import { redirect } from "next/navigation";

export default async function WorkflowsPage() {
  const authEnabled = Boolean(
    process.env.ADMIN_AUTH_REQUIRED === "true" &&
      process.env.DISCORD_CLIENT_ID &&
      process.env.DISCORD_CLIENT_SECRET &&
      process.env.DATABASE_URL?.trim()
  );

  if (authEnabled) {
    const session = await auth();
    if (!session || (session.user as { role?: string } | undefined)?.role !== "ADMIN") {
      redirect("/admin");
    }
  }

  let workflows: unknown[] = [];
  try {
    workflows = await prisma.workflow.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Failed to fetch workflows data:", error);
  }

  return <WorkflowsAdminClient initialWorkflows={workflows as never[]} />;
}