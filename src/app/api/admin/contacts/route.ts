import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";

const ALLOWED_CONTACT_STATUSES = new Set(["UNREAD", "READ", "REPLIED", "CONVERTED"]);

export async function PUT(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  let body: { id?: unknown; status?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const status = typeof body.status === "string" ? body.status.trim().toUpperCase() : "";

  if (!id) {
    return NextResponse.json({ error: "Contact id is required" }, { status: 400 });
  }
  if (!ALLOWED_CONTACT_STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid contact status" }, { status: 400 });
  }

  try {
    const contact = await prisma.contactSubmission.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json(contact);
  } catch {
    return NextResponse.json({ error: "Failed to update contact" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  let body: { id?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ error: "Contact id is required" }, { status: 400 });
  }

  try {
    await prisma.contactSubmission.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete contact" }, { status: 500 });
  }
}
