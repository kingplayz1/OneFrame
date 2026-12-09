import { auth, prisma } from "@/auth";
import ContentAdminClient from "./ContentAdminClient";
import { redirect } from "next/navigation";

export default async function ContentPage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  try {
    const [contentBlocks] = await Promise.all([
      prisma.contentBlock.findMany({
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    return (
      <ContentAdminClient
        initialContentBlocks={contentBlocks as any}
      />
    );
  } catch (error) {
    console.error("Failed to fetch content data:", error);
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load content blocks
      </div>
    );
  }
}