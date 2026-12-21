import { prisma } from "@/auth";
import HomeClient from "./HomeClient";
import { getPublicSiteConfig } from "@/lib/public-site-config";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "OneFrame Studios | Every story, down to the last frame.",
  description: "Award-winning video editing, VFX, and color grading studio crafting cinematic visual experiences that captivate and inspire. Gaming edits, cinematic montages, stream highlights, motion graphics, and thumbnails for YouTube, Instagram, TikTok. Professional video editing services for commercials, music videos, short films, and post-production projects.",
  keywords: [
    "video editing", "vfx", "color grading", "cinematic", "commercials",
    "music videos", "short films", "post-production", "gaming edits",
    "youtube editing", "instagram reels", "tiktok editing", "stream highlights",
    "motion graphics", "thumbnails", "video production",
    "award-winning video editing", "cinematic visual experiences",
    "professional video editing services", "post-production studio",
    "creative video content", "motion graphics studio"
  ],
  authors: [{ name: "OneFrame Studios" }],
  creator: "OneFrame Studios",
  publisher: "OneFrame Studios",
  openGraph: {
    title: "OneFrame Studios | Visual Media Experts",
    description: "Award-winning video editing, VFX, and color grading studio crafting cinematic visual experiences that captivate and inspire.",
    url: "https://oneframestudios.com",
    siteName: "OneFrame Studios",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
        width: 1200,
        height: 630,
        alt: "OneFrame Studios - Cinematic video editing"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "OneFrame Studios",
    description: "Award-winning video editing, VFX, and color grading studio.",
    images: ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"],
    creator: "@oneframestudios"
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  }
};

export default async function Home() {
  let featuredProjects: any[] = [];
  let teamCount = 0;
  let projectCount = 0;

  try {
    featuredProjects = await prisma.project.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        category: true,
        thumbnailUrl: true,
        videoUrl: true,
        editor: { select: { name: true, slug: true } },
      },
    });

    teamCount = await prisma.editor.count();
    projectCount = await prisma.project.count({ where: { status: "PUBLISHED" } });
  } catch (e) {
    console.error("Home page DB error:", e);
  }

  const siteConfig = await getPublicSiteConfig();

  return (
    <HomeClient
      featuredProjects={featuredProjects}
      teamCount={teamCount}
      projectCount={projectCount}
      siteConfig={siteConfig}
    />
  );
}
