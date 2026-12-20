import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const contentBlocks = await prisma.contentBlock.findMany({
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(contentBlocks);
  } catch (error) {
    console.error("Failed to fetch content blocks:", error);
    return NextResponse.json({ error: "Failed to fetch content blocks" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const contentBlock = await prisma.contentBlock.create({
      data: {
        key: data.key,
        page: data.page,
        type: data.type,
        content: data.content,
        locale: data.locale || "en",
        status: data.status || "DRAFT",
      },
    });
    return NextResponse.json(contentBlock);
  } catch (error) {
    console.error("Failed to create content block:", error);
    return NextResponse.json({ error: "Failed to create content block" }, { status: 500 });
  }
}