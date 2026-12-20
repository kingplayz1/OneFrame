import { auth } from "@/auth";
import AIAdminClient from "./AIAdminClient";
import { redirect } from "next/navigation";

export default async function AIPage() {
  const authEnabled = Boolean(
    process.env.ADMIN_AUTH_REQUIRED === "true" &&
      process.env.DISCORD_CLIENT_ID &&
      process.env.DISCORD_CLIENT_SECRET &&
      process.env.DATABASE_URL?.trim()
  );

  if (authEnabled) {
    const session = await auth();
    if (!session || (session.user as { role?: string } | undefined)?.role !== "ADMIN") {
      redirect("/admin");
    }
  }

  return <AIAdminClient />;
}