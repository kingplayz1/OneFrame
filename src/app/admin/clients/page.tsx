import { auth, prisma } from "@/auth";
import ClientsAdminClient from "./ClientsAdminClient";
import { redirect } from "next/navigation";

export default async function ClientsPage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  try {
    const [clients, editors] = await Promise.all([
      prisma.client.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          assignedTo: { select: { id: true, name: true } },
        },
      }),
      prisma.editor.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);

    return (
      <ClientsAdminClient
        initialClients={clients as any}
        editors={editors as any}
      />
    );
  } catch (error) {
    console.error("Failed to fetch clients data:", error);
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load clients data
      </div>
    );
  }
}