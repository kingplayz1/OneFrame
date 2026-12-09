import { auth, prisma } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Counts
    const [projects, contacts, editors, clients] = await Promise.all([
      prisma.project.count(),
      prisma.contactSubmission.count(),
      prisma.editor.count(),
      prisma.client.count(),
    ]);

    // Recent activity
    const recentContacts = await prisma.contactSubmission.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    // Recent projects
    const recentProjects = await prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return NextResponse.json({
      stats: { projects, contacts, editors, clients },
      recentContacts,
      recentProjects,
    });
  } catch (error) {
    console.error("Failed to fetch analytics data:", error);
    return NextResponse.json({ error: "Failed to fetch analytics data" }, { status: 500 });
  }
}