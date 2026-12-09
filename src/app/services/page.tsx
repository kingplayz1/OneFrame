import type { Metadata } from "next";
import ServicesClient from "./ServicesClient";

export const metadata: Metadata = {
  title: "Video Editing Services | Gaming, Cinematic, VFX, Color Grading - OneFrame Studios",
  description: "Professional video editing services: gaming edits, cinematic montages, color grading, VFX, motion graphics, and stream highlights for YouTube, Instagram, TikTok. Fast turnaround, broadcast quality. Editors: Vivek, Anurag Edits, Niloy Das, kingplayz.",
  keywords: [
    "video editing services", "gaming video editing", "cinematic editing", "color grading services",
    "vfx services", "motion graphics", "stream highlights", "youtube video editing",
    "instagram reels editing", "tiktok video editing", "post production services",
    "broadcast finishing", "pipeline architecture",
    "video editor", "colorist", "vfx artist", "motion designer",
    "creative team", "professional editors", "studio team",
    "Vivek", "Anurag Edits", "Niloy Das", "kingplayz", "saif",
    "need video editor", "need short editor", "need reel editor", "need tiktok editor",
    "need gaming editor", "need youtube editor", "need vfx editor", "need colorist",
    "hire video editor", "hire reel editor", "hire short editor", "hire tiktok editor",
    "freelance video editor", "freelance reel editor", "freelance gaming editor"
  ],
  openGraph: {
    title: "Video Editing Services | OneFrame Studios",
    description: "Professional video editing: gaming edits, cinematic montages, color grading, VFX, and motion graphics.",
    url: "https://oneframestudios.com/services",
    siteName: "OneFrame Studios",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
        width: 1200,
        height: 630,
        alt: "Video editing services - OneFrame Studios"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Video Editing Services | OneFrame Studios",
    description: "Professional video editing: gaming edits, cinematic montages, color grading, VFX.",
    images: ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"]
  }
};

export default function ServicesPage() {
  return <ServicesClient />;
}