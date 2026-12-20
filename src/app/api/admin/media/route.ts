import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const mediaAssets = await prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        project: { select: { id: true, title: true } },
        editor: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(mediaAssets);
  } catch (error) {
    console.error("Failed to fetch media assets:", error);
    return NextResponse.json({ error: "Failed to fetch media assets" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const mediaAsset = await prisma.mediaAsset.create({
      data: {
        projectId: data.projectId || null,
        editorId: data.editorId,
        filename: data.filename,
        originalName: data.originalName,
        mimeType: data.mimeType,
        size: data.size || 0,
        url: data.url,
        thumbnailUrl: data.thumbnailUrl || null,
        type: data.type || "RAW",
        status: data.status || "UPLOADED",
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
    console.error("Failed to create media asset:", error);
    return NextResponse.json({ error: "Failed to create media asset" }, { status: 500 });
  }
}