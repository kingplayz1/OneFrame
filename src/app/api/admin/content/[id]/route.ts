import { auth, prisma } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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