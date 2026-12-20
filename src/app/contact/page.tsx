import { prisma } from "@/auth";
import ContactClient from "./ContactClient";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Contact Us | Video Editing Inquiry - OneFrame Studios",
  description: "Ready to elevate your content? Contact OneFrame Studios for professional video editing, VFX, color grading, and motion graphics. Get a custom quote for your project.",
  keywords: [
    "contact video editing studio", "hire video editor", "video production quote",
    "freelance video editing", "post production services", "video editing inquiry",
    "gaming video editor hire", "youtube editor contact", "vfx studio contact"
  ],
  openGraph: {
    title: "Contact Us | OneFrame Studios",
    description: "Ready to elevate your content? Contact OneFrame Studios for professional video editing services.",
    url: "https://oneframestudios.com/contact",
    siteName: "OneFrame Studios",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
        width: 1200,
        height: 630,
        alt: "Contact OneFrame Studios"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Us | OneFrame Studios",
    description: "Get in touch for professional video editing services.",
    images: ["https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200"]
  }
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; bundle?: string }>;
}) {
  const params = await searchParams;
  let config: {
    address?: string | null;
    contactEmail?: string | null;
    phone?: string | null;
    discordUrl?: string | null;
    discordLabel?: string | null;
    instagramUrl?: string | null;
    instagramLabel?: string | null;
    youtubeUrl?: string | null;
    youtubeLabel?: string | null;
  } = {};

  try {
    const raw = await prisma.siteConfig.findUnique({ where: { key: "contact" } });
    if (raw) config = raw;
  } catch {
    // DB not available, fall back to empty (contact form still works)
  }

  // Structured data for Contact Page
  const contactSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "name": "Contact OneFrame Studios",
    "description": "Get in touch for professional video editing, VFX, color grading, and motion graphics services.",
    "url": "https://oneframestudios.com/contact",
    "mainEntity": {
      "@type": "Organization",
      "name": "OneFrame Studios",
      "url": "https://oneframestudios.com",
      "contactPoint": [
        {
          "@type": "ContactPoint",
          "telephone": config.phone || "+1-555-ONE-FRAME",
          "contactType": "customer service",
          "availableLanguage": ["English"],
          "hoursAvailable": {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            "opens": "09:00",
            "closes": "18:00"
          }
        }
      ],
      "email": config.contactEmail || "Saifullahkhan0994@gmail.com",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "New Delhi",
        "addressCountry": "IN"
      },
      "sameAs": [
        "https://www.instagram.com/oneframestudios",
        "https://www.youtube.com/@oneframestudios",
        "https://twitter.com/oneframestudios",
        "https://www.linkedin.com/company/oneframestudios"
      ]
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
      />
      <ContactClient
        config={config}
        initialService={typeof params.service === "string" ? params.service : undefined}
        initialBundle={typeof params.bundle === "string" ? params.bundle : undefined}
      />
    </>
  );
}
