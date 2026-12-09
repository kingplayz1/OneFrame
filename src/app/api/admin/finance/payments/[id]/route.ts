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
    const payment = await prisma.payment.update({
      where: { id },
      data: {
        invoiceId: data.invoiceId || null,
        clientId: data.clientId,
        amount: data.amount,
        currency: data.currency,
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

    // Update related invoice status if invoiceId changed or amount changed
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
          newStatus = "SENT";
        }
        await prisma.invoice.update({
          where: { id: data.invoiceId },
          data: { status: newStatus, paidDate: newStatus === "PAID" ? new Date() : null },
        });
      }
    }

    return NextResponse.json(payment);
  } catch (error) {
    console.error("Failed to update payment:", error);
    return NextResponse.json({ error: "Failed to update payment" }, { status: 500 });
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
    const payment = await prisma.payment.findUnique({ where: { id } });
    await prisma.payment.delete({ where: { id } });

    // Update related invoice status
    if (payment?.invoiceId) {
      const invoice = await prisma.invoice.findUnique({ where: { id: payment.invoiceId } });
      if (invoice) {
        const totalPaid = await prisma.payment.aggregate({
          where: { invoiceId: payment.invoiceId },
          _sum: { amount: true },
        });
        const paidAmount = totalPaid._sum.amount || 0;
        let newStatus = invoice.status;
        if (paidAmount >= invoice.total) {
          newStatus = "PAID";
        } else if (paidAmount > 0) {
          newStatus = "SENT";
        } else {
          newStatus = "SENT";
        }
        await prisma.invoice.update({
          where: { id: payment.invoiceId },
          data: { status: newStatus, paidDate: newStatus === "PAID" ? new Date() : null },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete payment:", error);
    return NextResponse.json({ error: "Failed to delete payment" }, { status: 500 });
  }
}