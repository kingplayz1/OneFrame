import { prisma } from "@/auth";
import type { Metadata } from "next";
import TeamClient from "./TeamClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Our Team | Video Editors, Colorists & VFX Artists - OneFrame Studios",
  description: "Meet the award-winning team at OneFrame Studios: expert video editors, color scientists, VFX artists, and motion designers specializing in gaming edits, cinematic films, and commercial post-production. Team: Vivek (Heads Editor), Anurag Edits, Niloy Das, kingplayz.",
  keywords: [
    "video editing team", "meet the editors", "post production artists", "vfx artists",
    "color grading experts", "motion graphics designers", "creative video team",
    "oneframe studios roster", "video production crew", "hire video editors",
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
    title: "Our Team | OneFrame Studios",
    description: "Meet the elite editors, color scientists, and VFX artists behind the magic.",
    url: "https://oneframestudios.com/team",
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
    title: "Our Team | OneFrame Studios",
    description: "Meet the elite editors, color scientists, and VFX artists behind the magic.",
    images: ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"]
  }
};

type TeamMember = {
  id: string;
  name: string;
  slug: string;
  role: string;
  bio: string | null;
  imageUrl: string | null;
  coverImageUrl: string | null;
  location: string | null;
  specialties: string[];
  software: string[];
  yearsExp: number | null;
  projectCount: number | null;
};

export default async function TeamPage() {
  let team: TeamMember[] = [];

  try {
    const rawTeam = await prisma.editor.findMany({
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
      },
    });
    team = rawTeam.map(member => ({
      id: member.id,
      name: member.name,
      slug: member.slug,
      role: (member.role || "Editor") as string,
      bio: member.bio,
      imageUrl: member.imageUrl,
      coverImageUrl: member.coverImageUrl,
      location: member.location,
      specialties: member.specialties || [],
      software: member.software || [],
      yearsExp: member.yearsExp,
      projectCount: member.projectCount,
    }));
  } catch (e) {
    console.error("Failed to fetch team:", e);
  }

  return <TeamClient team={team} />;
}