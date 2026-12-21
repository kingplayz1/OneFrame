import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PublicChromeTop, PublicChromeBottom } from "@/components/AppChrome";
import { getPublicSiteConfig } from "@/lib/public-site-config";

// Google Analytics 4 - monitoring your website traffic
// Uncomment and add your G-ID below to enable GA4 tracking
// const gaId = "G-XXXXXXXXXX";  // Replace with your Google Analytics 4 ID

const inter = Inter({ subsets: ["latin"] });
const SITE_URL = (process.env.APP_URL || "https://oneframestudios.com").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: {
    default: "OneFrame Studios | Every story, down to the last frame.",
    template: "%s | OneFrame Studios"
  },
  description: "Award-winning video editing, VFX, and color grading studio crafting cinematic visual experiences that captivate and inspire.",
  keywords: ["video editing", "vfx", "color grading", "cinematic", "commercials", "music videos", "short films", "post-production", "gaming edits", "youtube editing", "instagram reels", "tiktok editing", "stream highlights", "motion graphics", "thumbnails", "video production"],
  authors: [{ name: "OneFrame Studios" }],
  creator: "OneFrame Studios",
  publisher: "OneFrame Studios",
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "OneFrame Studios | Visual Media Experts",
    description: "Award-winning video editing, VFX, and color grading studio crafting cinematic visual experiences that captivate and inspire.",
    url: SITE_URL,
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
  },
  verification: {
    google: "c7ddfc15275a4757"
  }
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteConfig = await getPublicSiteConfig();
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "OneFrame Studios",
    "url": "https://oneframestudios.com",
    "logo": "https://oneframestudios.com/favicon.ico",
    "sameAs": [
      "https://www.instagram.com/oneframestudios",
      "https://www.youtube.com/@oneframestudios",
      "https://twitter.com/oneframestudios",
      "https://www.linkedin.com/company/oneframestudios"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": "+1-555-ONE-FRAME",
      "contactType": "customer service",
      "availableLanguage": ["English"]
    }
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "url": "https://oneframestudios.com",
    "name": "OneFrame Studios",
    "description": "Award-winning video editing, VFX, and color grading studio",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": "https://oneframestudios.com/search?q={search_term_string}"
      },
      "query-input": "required name=search_term_string"
    }
  };

  const professionalServiceSchema = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": "OneFrame Studios",
    "url": SITE_URL,
    "image": "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
    "description": "Award-winning video editing, VFX, motion graphics, thumbnail design, and color grading studio serving YouTubers, streamers, and brands.",
    "priceRange": "$$",
    "areaServed": "Worldwide",
    "serviceType": [
      "Video Editing",
      "Color Grading",
      "Motion Graphics",
      "VFX",
      "YouTube Thumbnail Design",
      "Short-Form Reels & Shorts Editing"
    ],
    "sameAs": [
      "https://www.instagram.com/oneframestudios",
      "https://www.youtube.com/@oneframestudios",
      "https://twitter.com/oneframestudios",
      "https://www.linkedin.com/company/oneframestudios"
    ]
  };

  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <meta name="google-site-verification" content="googlec7ddfc15275a4757" />
        <meta name="google-site-verification" content="3hcB_St31vIyFPyaI85QgHUHpd3VZu0Mjt880Rvqkio" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(professionalServiceSchema) }}
        />
      </head>
      <body className={`${inter.className} antialiased bg-[#050505] text-[#f5f5f5] min-h-full flex flex-col`}>
        <PublicChromeTop />
        <main className="flex-1">
          {children}
        </main>
        <PublicChromeBottom siteConfig={siteConfig} />
      </body>
    </html>
  );
}
