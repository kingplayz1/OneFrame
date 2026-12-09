import { auth, prisma } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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