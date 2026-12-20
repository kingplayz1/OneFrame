import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const { id } = await params;
    const data = await request.json();
    const contentBlock = await prisma.contentBlock.update({
      where: { id },
      data: {
        key: data.key,
        page: data.page,
        type: data.type,
        content: data.content,
        locale: data.locale,
        status: data.status,
        version: { increment: 1 },
      },
    });
    return NextResponse.json(contentBlock);
  } catch (error) {
    console.error("Failed to update content block:", error);
    return NextResponse.json({ error: "Failed to update content block" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const { id } = await params;
    await prisma.contentBlock.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete content block:", error);
    return NextResponse.json({ error: "Failed to delete content block" }, { status: 500 });
  }
}