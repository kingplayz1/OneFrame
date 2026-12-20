import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        client: { select: { id: true, name: true } },
        invoice: { select: { id: true, number: true } },
      },
    });
    return NextResponse.json(payments);
  } catch (error) {
    console.error("Failed to fetch payments:", error);
    return NextResponse.json({ error: "Failed to fetch payments" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = await request.json();
    const payment = await prisma.payment.create({
      data: {
        invoiceId: data.invoiceId || null,
        clientId: data.clientId,
        amount: data.amount,
        currency: data.currency || "USD",
        method: data.method,
        reference: data.reference,
        date: new Date(data.date),
        notes: data.notes,
      },
      include: {
        client: { select: { id: true, name: true } },
        invoice: { select: { id: true, number: true } },
      },
    });

    // If payment is for an invoice, update invoice status
    if (data.invoiceId) {
      const invoice = await prisma.invoice.findUnique({ where: { id: data.invoiceId } });
      if (invoice) {
        const totalPaid = await prisma.payment.aggregate({
          where: { invoiceId: data.invoiceId },
          _sum: { amount: true },
        });
        const paidAmount = totalPaid._sum.amount || 0;
        let newStatus = invoice.status;
        if (paidAmount >= invoice.total) {
          newStatus = "PAID";
        } else if (paidAmount > 0) {
          newStatus = "SENT"; // Partially paid
        }
        await prisma.invoice.update({
          where: { id: data.invoiceId },
          data: { status: newStatus, paidDate: newStatus === "PAID" ? new Date() : null },
        });
      }
    }

    return NextResponse.json(payment);
  } catch (error) {
    console.error("Failed to create payment:", error);
    return NextResponse.json({ error: "Failed to create payment" }, { status: 500 });
  }
}