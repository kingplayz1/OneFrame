import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";

const editorFields = (body: Record<string, unknown>) => ({
  name: body.name as string,
  slug: body.slug as string,
  roleId: body.roleId as string,
  bio: (body.bio as string) || null,
  software: (body.software as string[]) || [],
  specialties: (body.specialties as string[]) || [],
  imageUrl: (body.imageUrl as string) || null,
  coverImageUrl: (body.coverImageUrl as string) || null,
  showreelUrl: (body.showreelUrl as string) || null,
  instagramUrl: (body.instagramUrl as string) || null,
  youtubeUrl: (body.youtubeUrl as string) || null,
  twitterUrl: (body.twitterUrl as string) || null,
  yearsExp: body.yearsExp != null ? Number(body.yearsExp) : null,
  projectCount: body.projectCount != null ? Number(body.projectCount) : null,
  location: (body.location as string) || null,
});

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const editors = await prisma.editor.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(editors);
  } catch { return NextResponse.json({ error: "DB error" }, { status: 500 }); }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = await req.json();
    const editor = await prisma.editor.create({ data: editorFields(body) });
    return NextResponse.json(editor);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to create";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = await req.json();
    const editor = await prisma.editor.update({
      where: { id: body.id as string },
      data: editorFields(body),
    });
    return NextResponse.json(editor);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const { id } = await req.json();
    await prisma.editor.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Failed to delete" }, { status: 500 }); }
}
