import { prisma } from "@/auth";
import { notFound } from "next/navigation";
import MemberPortfolioClient from "./MemberPortfolioClient";
import type { Metadata } from "next";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const member = await prisma.editor.findUnique({
      where: { slug },
      select: { name: true, role: true, bio: true, imageUrl: true }
    });
    if (!member) return {};
    return {
      title: `${member.name} — ${member.role} | OneFrame Studios`,
      description: member.bio?.slice(0, 160) ?? `${member.name} is a ${member.role} at OneFrame Studios.`,
      openGraph: {
        title: `${member.name} | ${member.role}`,
        description: member.bio?.slice(0, 160) ?? `${member.name} is a ${member.role} at OneFrame Studios.`,
        images: member.imageUrl ? [{ url: member.imageUrl }] : [],
        type: 'profile',
      },
      twitter: {
        card: "summary_large_image",
        title: `${member.name} | ${member.role}`,
        description: member.bio?.slice(0, 160) ?? `${member.name} is a ${member.role} at OneFrame Studios.`,
        images: member.imageUrl ? [member.imageUrl] : [],
      }
    };
  } catch { return {}; }
}

export default async function MemberPortfolioPage({ params }: Props) {
  const { slug } = await params;

  // Read editor with Prisma select that returns role as string
  const rawMember = await prisma.editor.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      role: true,
      bio: true,
      software: true,
      specialties: true,
      imageUrl: true,
      coverImageUrl: true,
      showreelUrl: true,
      instagramUrl: true,
      youtubeUrl: true,
      twitterUrl: true,
      yearsExp: true,
      projectCount: true,
      location: true,
      projects: {
        select: {
          id: true,
          title: true,
          category: true,
          thumbnailUrl: true,
          videoUrl: true,
        }
      },
    },
  });

  // Type-safe mapping - Prisma may return role as optional, cast to string
  let member: {
    id: string; name: string; slug: string; role: string; bio: string | null;
    software: string[]; specialties: string[]; imageUrl: string | null;
    coverImageUrl: string | null; showreelUrl: string | null;
    instagramUrl: string | null; youtubeUrl: string | null; twitterUrl: string | null;
    yearsExp: number | null; projectCount: number | null; location: string | null;
    projects?: { id: string; title: string; category: string; thumbnailUrl: string | null; videoUrl: string | null }[];
  } | null = null;

  if (rawMember) {
    member = {
      id: rawMember.id,
      name: rawMember.name,
      slug: rawMember.slug,
      role: (rawMember.role || "Editor") as string,
      bio: rawMember.bio,
      software: rawMember.software || [],
      specialties: rawMember.specialties || [],
      imageUrl: rawMember.imageUrl,
      coverImageUrl: rawMember.coverImageUrl,
      showreelUrl: rawMember.showreelUrl,
      instagramUrl: rawMember.instagramUrl,
      youtubeUrl: rawMember.youtubeUrl,
      twitterUrl: rawMember.twitterUrl,
      yearsExp: rawMember.yearsExp,
      projectCount: rawMember.projectCount,
      location: rawMember.location,
      projects: rawMember.projects,
    };
  }

  if (!member) return notFound();

  return <MemberPortfolioClient member={member} />;
}