import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const events = await prisma.timelineEvent.findMany({ orderBy: { year: "desc" } });
    return NextResponse.json(events);
  } catch { return NextResponse.json({ error: "DB error" }, { status: 500 }); }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = await req.json();
    const event = await prisma.timelineEvent.create({
      data: { year: body.year, title: body.title, description: body.description },
    });
    return NextResponse.json(event);
  } catch { return NextResponse.json({ error: "Failed to create" }, { status: 500 }); }
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = await req.json();
    const event = await prisma.timelineEvent.update({
      where: { id: body.id },
      data: { year: body.year, title: body.title, description: body.description },
    });
    return NextResponse.json(event);
  } catch { return NextResponse.json({ error: "Failed to update" }, { status: 500 }); }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const { id } = await req.json();
    await prisma.timelineEvent.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Failed to delete" }, { status: 500 }); }
}
