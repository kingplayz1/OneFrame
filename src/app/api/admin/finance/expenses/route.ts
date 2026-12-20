import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const expenses = await prisma.expense.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        project: { select: { id: true, title: true } },
        editor: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(expenses);
  } catch (error) {
    console.error("Failed to fetch expenses:", error);
    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const expense = await prisma.expense.create({
      data: {
        projectId: data.projectId || null,
        editorId: data.editorId || null,
        category: data.category,
        vendor: data.vendor,
        amount: data.amount,
        currency: data.currency || "USD",
        date: new Date(data.date),
        receiptUrl: data.receiptUrl,
        billable: data.billable || false,
        notes: data.notes,
      },
      include: {
        project: { select: { id: true, title: true } },
        editor: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(expense);
  } catch (error) {
    console.error("Failed to create expense:", error);
    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 });
  }
}