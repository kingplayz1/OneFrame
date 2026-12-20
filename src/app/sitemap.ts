import { MetadataRoute } from "next";
import prisma from "@/database/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.APP_URL || "https://oneframestudios.com").replace(/\/+$/, "");

  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/services`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/projects`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/team`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/privacy-policy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms-of-service`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ];

  let dynamicPages: MetadataRoute.Sitemap = [];

  try {
    const editors = await prisma.editor.findMany({
      where: { slug: { not: "" } },
      select: { slug: true, updatedAt: true },
    });

    dynamicPages = dynamicPages.concat(
      editors.map((editor) => ({
        url: `${baseUrl}/team/${editor.slug}`,
        lastModified: editor.updatedAt || new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }))
    );

    const projects = await prisma.project.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, updatedAt: true },
    });

    dynamicPages = dynamicPages.concat(
      projects.map((project) => ({
        url: `${baseUrl}/projects/${project.id}`,
        lastModified: project.updatedAt || new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.7,
      }))
    );
  } catch {
    // Return static sitemap pages when DB is unavailable
  }

  return [...staticPages, ...dynamicPages];
}