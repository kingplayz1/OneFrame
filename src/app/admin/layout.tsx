import { notFound } from "next/navigation";
import { AdminStoreProvider } from "@/lib/admin/store";
import { AdminShell } from "@/components/admin/AdminShell";
import { loadRealAdminData } from "@/lib/admin/load-real-data";
import { getVerifiedSession, hasAdminAccess } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getVerifiedSession();

  // Fail closed: anyone without verified ADMIN permission receives a real 404 page
  // so the existence of the admin console is never disclosed.
  if (!hasAdminAccess(session)) {
    notFound();
  }

  const realData = await loadRealAdminData();
  const userName = session?.user.name || "Admin";

  return (
    <AdminStoreProvider initialData={realData}>
      <AdminShell userName={userName} userRoleLabel="Administrator" authMode="discord">
        {children}
      </AdminShell>
    </AdminStoreProvider>
  );
}
