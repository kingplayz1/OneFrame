import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const workflows = await prisma.workflow.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(workflows);
  } catch (error) {
    console.error("Failed to fetch workflows:", error);
    return NextResponse.json({ error: "Failed to fetch workflows" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const workflow = await prisma.workflow.create({
      data: {
        name: data.name,
        trigger: data.trigger,
        conditions: data.conditions || [],
        actions: data.actions || [],
        enabled: data.enabled ?? true,
      },
    });
    return NextResponse.json(workflow);
  } catch (error) {
    console.error("Failed to create workflow:", error);
    return NextResponse.json({ error: "Failed to create workflow" }, { status: 500 });
  }
}