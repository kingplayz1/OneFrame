import { notFound } from "next/navigation";
import { AdminStoreProvider } from "@/lib/admin/store";
import { ClientPortalView } from "@/components/admin/views/ClientPortalView";
import { loadRealAdminData } from "@/lib/admin/load-real-data";
import { getVerifiedSession, hasPortalAccess } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function ClientPortalPage() {
  const session = await getVerifiedSession();

  // Fail closed: anyone without verified portal permission receives a real 404 page.
  if (!hasPortalAccess(session)) {
    notFound();
  }

  const realData = await loadRealAdminData();

  return (
    <AdminStoreProvider initialData={realData}>
      <ClientPortalView />
    </AdminStoreProvider>
  );
}
