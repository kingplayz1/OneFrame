"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CustomCursor from "@/components/CustomCursor";
import SoundEffects from "@/components/SoundEffects";
import type { PublicSiteConfig } from "@/lib/site-config-defaults";

export function PublicChromeTop() {
  const pathname = usePathname();
  const isWorkspace = pathname?.startsWith("/admin") || pathname?.startsWith("/portal");

  useEffect(() => {
    if (isWorkspace) {
      document.body.classList.remove("md:cursor-none", "cursor-none");
    } else {
      document.body.classList.add("md:cursor-none");
    }
  }, [isWorkspace]);

  if (isWorkspace) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 pointer-events-none opacity-[0.03] mix-blend-difference"
        style={{
          backgroundImage:
            "url('https://upload.wikimedia.org/wikipedia/commons/7/76/1k_Dissolve_Noise_Texture.png')",
          backgroundSize: "200px 200px",
        }}
      />
      <SoundEffects />
      <CustomCursor />
      <Navbar />
    </>
  );
}

export function PublicChromeBottom({ siteConfig }: { siteConfig?: PublicSiteConfig }) {
  const pathname = usePathname();
  const isWorkspace = pathname?.startsWith("/admin") || pathname?.startsWith("/portal");
  if (isWorkspace) return null;
  return <Footer siteConfig={siteConfig} />;
}
