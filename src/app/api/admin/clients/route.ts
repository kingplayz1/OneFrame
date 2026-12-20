import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const clients = await prisma.client.findMany({
      orderBy: { updatedAt: "desc" },
      include: { assignedTo: { select: { id: true, name: true } } }
    });
    return NextResponse.json(clients);
  } catch (error) {
    console.error("Failed to fetch clients:", error);
    return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const client = await prisma.client.create({
      data: {
        name: data.name,
        company: data.company,
        email: data.email,
        phone: data.phone,
        website: data.website,
        status: data.status || "LEAD",
        source: data.source,
        assignedToId: data.assignedToId,
        tags: data.tags || [],
        notes: data.notes,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country,
      },
      include: { assignedTo: { select: { id: true, name: true } } }
    });
    return NextResponse.json(client);
  } catch (error) {
    console.error("Failed to create client:", error);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}