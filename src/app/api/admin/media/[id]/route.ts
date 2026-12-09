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
    const mediaAsset = await prisma.mediaAsset.update({
      where: { id },
      data: {
        projectId: data.projectId || null,
        editorId: data.editorId,
        filename: data.filename,
        originalName: data.originalName,
        mimeType: data.mimeType,
        size: data.size,
        url: data.url,
        thumbnailUrl: data.thumbnailUrl || null,
        type: data.type,
        status: data.status,
        tags: data.tags || [],
        metadata: data.metadata,
      },
      include: {
        project: { select: { id: true, title: true } },
        editor: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(mediaAsset);
  } catch (error) {
    console.error("Failed to update media asset:", error);
    return NextResponse.json({ error: "Failed to update media asset" }, { status: 500 });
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
    await prisma.mediaAsset.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete media asset:", error);
    return NextResponse.json({ error: "Failed to delete media asset" }, { status: 500 });
  }
}