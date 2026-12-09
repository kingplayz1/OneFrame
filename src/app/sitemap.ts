import { MetadataRoute } from "next";
import { prisma } from "@/auth";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://oneframe-cyan.vercel.app";

  const staticPages = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/services`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/team`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
  ];

  // Dynamic pages from database
  let dynamicPages: MetadataRoute.Sitemap = [];

  try {
    // Team member pages
    const editors = await prisma.editor.findMany({
      where: { slug: { not: "" } },
      select: { slug: true, updatedAt: true }
    });

    dynamicPages = dynamicPages.concat(
      editors.map((editor) => ({
        url: `${baseUrl}/team/${editor.slug}`,
        lastModified: editor.updatedAt || new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }))
    );

    // Project pages
    const projects = await prisma.project.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, updatedAt: true }
    });

    dynamicPages = dynamicPages.concat(
      projects.map((project) => ({
        url: `${baseUrl}/projects/${project.id}`,
        lastModified: project.updatedAt || new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.7,
      }))
    );
  } catch (error) {
    console.error("Sitemap generation error:", error);
  }

  return [...staticPages, ...dynamicPages];
}