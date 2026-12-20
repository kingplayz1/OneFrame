import { prisma } from "@/auth";
import { Suspense } from "react";
import ProjectsClient from "./ProjectsClient";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Project Vault | Video Editing Portfolio - OneFrame Studios",
  description: "Explore our curated portfolio of high-end video editing projects: gaming montages, cinematic films, commercials, music videos, and VFX showcases by OneFrame Studios editors. Team: Vivek, Anurag Edits, Niloy Das, kingplayz.",
  keywords: [
    "video editing portfolio", "gaming montages", "cinematic projects", "commercial editing",
    "music video editing", "vfx showcase", "editor portfolio", "post production work",
    "video editing examples", "creative video projects",
    "video editor", "colorist", "vfx artist", "motion designer",
    "creative team", "professional editors", "studio team",
    "editing professionals", "color grading artist", "VFX specialist",
    "Vivek", "Anurag Edits", "Niloy Das", "kingplayz", "saif",
    "need video editor", "need short editor", "need reel editor", "need tiktok editor",
    "need gaming editor", "need youtube editor", "need vfx editor", "need colorist",
    "hire video editor", "hire reel editor", "hire short editor", "hire tiktok editor",
    "freelance video editor", "freelance reel editor", "freelance gaming editor"
  ],
  openGraph: {
    title: "Project Vault | OneFrame Studios",
    description: "Explore our curated selection of high-end visual masterpieces cut by the OneFrame Studios editing team.",
    url: "https://oneframestudios.com/projects",
    siteName: "OneFrame Studios",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
        width: 1200,
        height: 630,
        alt: "OneFrame Studios Project Portfolio"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Project Vault | OneFrame Studios",
    description: "Explore our curated portfolio of high-end video editing projects.",
    images: ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"]
  }
};

type ProjectType = {
  id: string;
  title: string;
  category: string;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  status: string;
  editor: { name: string; slug: string } | null;
};

function ProjectsClientWrapper({ projects }: { projects: ProjectType[] }) {
  return <ProjectsClient projects={projects} />;
}

export default async function ProjectsPage() {
  let projects: {
    id: string;
    title: string;
    category: string;
    videoUrl: string | null;
    thumbnailUrl: string | null;
    status: string;
    editor: { name: string; slug: string } | null;
  }[] = [];

  try {
    projects = await prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        category: true,
        videoUrl: true,
        thumbnailUrl: true,
        status: true,
        editor: { select: { name: true, slug: true } }
      }
    });
  } catch (e) {
    console.error("Failed to fetch projects:", e);
  }

  const siteUrl = (process.env.APP_URL || "https://oneframestudios.com").replace(/\/+$/, "");

  // Structured data for ItemList (Project Portfolio with VideoObject entries)
  const projectListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "OneFrame Studios Project Portfolio",
    "description": "Curated portfolio of high-end video editing projects",
    "numberOfItems": projects.length,
    "itemListElement": projects.map((project, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": project.videoUrl
        ? {
            "@type": "VideoObject",
            "name": project.title,
            "description": `${project.category} video edit produced by OneFrame Studios`,
            "thumbnailUrl": project.thumbnailUrl
              ? [project.thumbnailUrl]
              : ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"],
            "contentUrl": project.videoUrl,
            "embedUrl": project.videoUrl,
            "uploadDate": new Date().toISOString(),
            "publisher": {
              "@type": "Organization",
              "name": "OneFrame Studios",
              "url": siteUrl
            }
          }
        : {
            "@type": "CreativeWork",
            "name": project.title,
            "description": `${project.category} project by OneFrame Studios`,
            "url": `${siteUrl}/projects`,
            "image": project.thumbnailUrl,
            "author": project.editor
              ? {
                  "@type": "Person",
                  "name": project.editor.name
                }
              : undefined
          }
    }))
  };

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#030303] flex items-center justify-center"><div className="text-gray-400">Loading projects...</div></div>}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectListSchema) }}
      />
      <ProjectsClientWrapper projects={projects} />
    </Suspense>
  );
}
