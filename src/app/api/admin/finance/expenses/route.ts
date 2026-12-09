import { auth, prisma } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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