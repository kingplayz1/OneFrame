import { auth, prisma } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "summary";

  try {
    if (type === "summary") {
      const [
        invoices,
        payments,
        expenses,
        clients,
      ] = await Promise.all([
        prisma.invoice.findMany({
          select: { status: true, total: true, paidDate: true, issueDate: true },
        }),
        prisma.payment.findMany({
          select: { amount: true, date: true, invoiceId: true },
        }),
        prisma.expense.findMany({
          select: { amount: true, category: true, date: true, projectId: true, billable: true },
        }),
        prisma.client.findMany({
          select: { lifetimeValue: true, totalProjects: true, status: true },
        }),
      ]);

      const paidInvoices = invoices.filter(i => i.status === "PAID");
      const totalRevenue = paidInvoices.reduce((sum, i) => sum + (i.total || 0), 0);
      const outstandingInvoices = invoices.filter(i => ["SENT", "VIEWED", "OVERDUE"].includes(i.status));
      const outstandingAmount = outstandingInvoices.reduce((sum, i) => sum + (i.total || 0), 0);
      const overdueInvoices = invoices.filter(i => i.status === "OVERDUE");
      const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      const totalPayments = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const profitMargin = totalRevenue - totalExpenses;

      // Monthly revenue for last 12 months
      const monthlyRevenue: Record<string, number> = {};
      const monthlyExpenses: Record<string, number> = {};

      paidInvoices.forEach(inv => {
        if (inv.paidDate) {
          const month = new Date(inv.paidDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
          monthlyRevenue[month] = (monthlyRevenue[month] || 0) + (inv.total || 0);
        }
      });

      expenses.forEach(exp => {
        const month = new Date(exp.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        monthlyExpenses[month] = (monthlyExpenses[month] || 0) + (exp.amount || 0);
      });

      // Expenses by category
      const expensesByCategory: Record<string, number> = {};
      expenses.forEach(exp => {
        expensesByCategory[exp.category] = (expensesByCategory[exp.category] || 0) + (exp.amount || 0);
      });

      // Client stats
      const activeClients = clients.filter(c => c.status === "ACTIVE").length;
      const totalLTV = clients.reduce((sum, c) => sum + (c.lifetimeValue || 0), 0);

      return NextResponse.json({
        totalRevenue,
        outstandingAmount,
        totalExpenses,
        totalPayments,
        profitMargin,
        overdueCount: overdueInvoices.length,
        activeClients,
        totalLTV,
        monthlyRevenue,
        monthlyExpenses,
        expensesByCategory,
      });
    }

    if (type === "aging") {
      const invoices = await prisma.invoice.findMany({
        where: { status: { in: ["SENT", "VIEWED", "OVERDUE"] } },
        include: { client: { select: { id: true, name: true } } },
      });

      const now = new Date();
      const aging = invoices.map(inv => {
        const dueDate = new Date(inv.dueDate);
        const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        let bucket = "Current";
        if (daysOverdue > 90) bucket = "90+ days";
        else if (daysOverdue > 60) bucket = "61-90 days";
        else if (daysOverdue > 30) bucket = "31-60 days";
        else if (daysOverdue > 0) bucket = "1-30 days";
        return { ...inv, daysOverdue: Math.max(0, daysOverdue), bucket };
      });

      const agingSummary: Record<string, { count: number; amount: number }> = {};
      aging.forEach(inv => {
        agingSummary[inv.bucket] = agingSummary[inv.bucket] || { count: 0, amount: 0 };
        agingSummary[inv.bucket].count++;
        agingSummary[inv.bucket].amount += inv.total || 0;
      });

      return NextResponse.json({ invoices: aging, summary: agingSummary });
    }

    if (type === "pnl") {
      const [invoices, expenses, payments] = await Promise.all([
        prisma.invoice.findMany({ select: { total: true, status: true, paidDate: true } }),
        prisma.expense.findMany({ select: { amount: true, category: true, date: true } }),
        prisma.payment.findMany({ select: { amount: true, date: true } }),
      ]);

      const revenue = invoices.filter(i => i.status === "PAID").reduce((sum, i) => sum + (i.total || 0), 0);
      const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      const profit = revenue - totalExpenses;
      const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

      const expensesByCategory: Record<string, number> = {};
      expenses.forEach(e => {
        expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + (e.amount || 0);
      });

      return NextResponse.json({
        revenue,
        expenses: totalExpenses,
        profit,
        margin: Math.round(margin * 100) / 100,
        expensesByCategory,
      });
    }

    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  } catch (error) {
    console.error("Failed to generate report:", error);
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}