import { auth, prisma } from "@/auth";
import AnalyticsAdminClient from "./AnalyticsAdminClient";
import { redirect } from "next/navigation";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  try {
    // Fetch basic analytics data
    const [projects, contacts, editors, clients] = await Promise.all([
      prisma.project.count(),
      prisma.contactSubmission.count(),
      prisma.editor.count(),
      prisma.client.count(),
    ]);

    return (
      <AnalyticsAdminClient
        initialStats={{ projects, contacts, editors, clients }}
      />
    );
  } catch (error) {
    console.error("Failed to fetch analytics data:", error);
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load analytics
      </div>
    );
  }
}