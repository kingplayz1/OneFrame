import type { Metadata } from "next";
import ServicesClient from "./ServicesClient";
import { getPublicServicesCatalog } from "@/lib/public-services-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Video Editing Services & Pricing | OneFrame Studios",
  description:
    "Explore OneFrame Studios post-production services: YouTube & gaming edits, Shorts & Reels bundles, cinematic editing, color grading, VFX, thumbnails, and streamer packs with clear turnaround times and upfront pricing.",
  alternates: {
    canonical: "https://oneframestudios.com/services",
  },
  keywords: [
    "video editing services",
    "youtube video editing pricing",
    "gaming video editing",
    "instagram reels editing",
    "tiktok video editing",
    "shorts bundle",
    "cinematic editing",
    "color grading services",
    "vfx compositing",
    "motion graphics",
    "youtube thumbnail design",
    "streamer pack",
    "OneFrame Studios",
  ],
  openGraph: {
    title: "Video Editing Services & Pricing | OneFrame Studios",
    description:
      "Clear post-production packages for creators and brands: long-form YouTube editing, Shorts bundles, color grading, VFX, thumbnails, and full streamer packs.",
    url: "https://oneframestudios.com/services",
    siteName: "OneFrame Studios",
    type: "website",
    images: [
      {
        url: "/images/services-editing-suite.jpg",
        width: 1280,
        height: 720,
        alt: "OneFrame Studios post-production editing suite",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Video Editing Services & Pricing | OneFrame Studios",
    description:
      "Long-form edits, Shorts & Reels bundles, cinematic cuts, color grading, VFX, and creator branding.",
    images: ["/images/services-editing-suite.jpg"],
  },
};

export default async function ServicesPage() {
  const { services, packages } = await getPublicServicesCatalog();
  return <ServicesClient services={services} packages={packages} />;
}