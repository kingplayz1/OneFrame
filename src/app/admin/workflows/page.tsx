import { auth, prisma } from "@/auth";
import WorkflowsAdminClient from "./WorkflowsAdminClient";
import { redirect } from "next/navigation";

export default async function WorkflowsPage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  try {
    const [workflows] = await Promise.all([
      prisma.workflow.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return (
      <WorkflowsAdminClient
        initialWorkflows={workflows as any}
      />
    );
  } catch (error) {
    console.error("Failed to fetch workflows data:", error);
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load workflows
      </div>
    );
  }
}