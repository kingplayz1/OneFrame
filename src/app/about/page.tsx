import { prisma } from "@/auth";
import AboutClient from "./AboutClient";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "The Roster | Meet Our Video Editors & VFX Artists - OneFrame Studios",
  description: "Meet the elite team of video editors, color scientists, and VFX artists at OneFrame Studios. Specializing in gaming edits, cinematic montages, color grading, and motion graphics. Team: Vivek (Heads Editor), Anurag Edits, Niloy Das, kingplayz.",
  keywords: [
    "video editing team", "meet the editors", "post production artists", "vfx artists",
    "color grading experts", "motion graphics designers", "creative video team",
    "oneframe studios roster", "video production crew",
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
    title: "The Roster | OneFrame Studios",
    description: "Meet the elite editors, color scientists, and VFX artists behind the magic.",
    url: "https://oneframestudios.com/about",
    siteName: "OneFrame Studios",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
        width: 1200,
        height: 630,
        alt: "OneFrame Studios Team"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "The Roster | OneFrame Studios",
    description: "Meet the elite editors, color scientists, and VFX artists behind the magic.",
    images: ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"]
  }
};

export default async function AboutPage() {
  let team: any[] = [];
  let timeline: any[] = [];

  try {
    team = await prisma.editor.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        role: true,
        bio: true,
        imageUrl: true,
        coverImageUrl: true,
        location: true,
        specialties: true,
        software: true,
        yearsExp: true,
        projectCount: true,
      }
    });

    timeline = await prisma.timelineEvent.findMany({
      orderBy: { year: "desc" },
      select: {
        id: true,
        year: true,
        title: true,
        description: true,
      }
    });
  } catch (e) {
    console.error("Failed to fetch about data:", e);
  }

  // Structured data for Team (Organization with employees)
  const teamSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "OneFrame Studios",
    "url": "https://oneframestudios.com",
    "description": "Award-winning video editing, VFX, and color grading studio",
    "employee": team.map((member) => ({
      "@type": "Person",
      "name": member.name,
      "jobTitle": member.role,
      "description": member.bio,
      "image": member.imageUrl,
      "worksFor": {
        "@type": "Organization",
        "name": "OneFrame Studios"
      },
      "knowsAbout": member.specialties,
      "url": `https://oneframestudios.com/team/${member.slug}`
    }))
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(teamSchema) }}
      />
      <AboutClient team={team} timeline={timeline} />
    </>
  );
}
