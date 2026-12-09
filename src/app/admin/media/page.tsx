import { auth, prisma } from "@/auth";
import MediaAdminClient from "./MediaAdminClient";
import { redirect } from "next/navigation";

export default async function MediaPage() {
  const session = await auth();
  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/admin");
  }

  try {
    const [mediaAssets, projects, editors] = await Promise.all([
      prisma.mediaAsset.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          project: { select: { id: true, title: true } },
          editor: { select: { id: true, name: true } },
        },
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
      <MediaAdminClient
        initialMediaAssets={mediaAssets as any}
        projects={projects as any}
        editors={editors as any}
      />
    );
  } catch (error) {
    console.error("Failed to fetch media data:", error);
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load media library
      </div>
    );
  }
}