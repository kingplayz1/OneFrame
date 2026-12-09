import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CustomCursor from "@/components/CustomCursor";
import SoundEffects from "@/components/SoundEffects";
import { Analytics } from "@vercel/analytics/next";

// Google Analytics 4 - monitoring your website traffic
// Uncomment and add your G-ID below to enable GA4 tracking
// const gaId = "G-XXXXXXXXXX";  // Replace with your Google Analytics 4 ID

const inter = Inter({ subsets: ["latin"] });
<meta name="google-site-verification" content="3hcB_St31vIyFPyaI85QgHUHpd3VZu0Mjt880Rvqkio" />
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
  metadataBase: new URL("https://oneframestudios.com"),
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
  },
  verification: {
    google: "c7ddfc15275a4757"
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
      </head>
      <body className={`${inter.className} antialiased bg-[#050505] text-[#f5f5f5] min-h-full flex flex-col cursor-none`}>
        {/* Global Cinematic Film Grain */}
        <div className="fixed inset-0 z-50 pointer-events-none opacity-[0.03] mix-blend-difference" style={{ backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/7/76/1k_Dissolve_Noise_Texture.png')", backgroundSize: "200px 200px" }}></div>

        <SoundEffects />
        <CustomCursor />
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
