import { auth, prisma } from "@/auth";
import FinanceAdminClient from "./FinanceAdminClient";
import { redirect } from "next/navigation";

export default async function FinancePage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  try {
    const [invoices, payments, expenses, clients, projects, editors] = await Promise.all([
      prisma.invoice.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          client: { select: { id: true, name: true } },
          project: { select: { id: true, title: true } },
        },
      }),
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          client: { select: { id: true, name: true } },
          invoice: { select: { id: true, number: true } },
        },
      }),
      prisma.expense.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          project: { select: { id: true, title: true } },
          editor: { select: { id: true, name: true } },
        },
      }),
      prisma.client.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true, status: true },
      }),
      prisma.project.findMany({
        orderBy: { title: "asc" },
        select: { id: true, title: true },
      }),
      prisma.editor.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);

    return (
      <FinanceAdminClient
        initialInvoices={invoices}
        initialPayments={payments}
        initialExpenses={expenses}
        clients={clients as any}
        projects={projects as any}
        editors={editors as any}
      />
    );
  } catch (error) {
    console.error("Failed to fetch finance data:", error);
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load finance data
      </div>
    );
  }
}