import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const invoices = await prisma.invoice.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, title: true } },
      },
    });
    return NextResponse.json(invoices);
  } catch (error) {
    console.error("Failed to fetch invoices:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const invoice = await prisma.invoice.create({
      data: {
        number: data.number,
        clientId: data.clientId,
        projectId: data.projectId || null,
        status: data.status || "DRAFT",
        currency: data.currency || "USD",
        subtotal: data.subtotal || 0,
        tax: data.tax || 0,
        total: data.total || 0,
        issueDate: new Date(data.issueDate),
        dueDate: new Date(data.dueDate),
        paidDate: data.paidDate ? new Date(data.paidDate) : null,
        notes: data.notes,
        items: data.items || [],
      },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, title: true } },
      },
    });
    return NextResponse.json(invoice);
  } catch (error) {
    console.error("Failed to create invoice:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}