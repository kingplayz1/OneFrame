"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DEFAULT_PUBLIC_SITE_CONFIG,
  type PublicSiteConfig,
} from "@/lib/site-config-defaults";

export default function Footer({ siteConfig }: { siteConfig?: PublicSiteConfig }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) return null;

  const cfg = siteConfig ?? DEFAULT_PUBLIC_SITE_CONFIG;
  const email = cfg.contactEmail || DEFAULT_PUBLIC_SITE_CONFIG.contactEmail;
  const address = cfg.contactAddress || DEFAULT_PUBLIC_SITE_CONFIG.contactAddress;
  const phone = cfg.contactPhone?.trim() || "";
  const tagline = cfg.footerTagline || DEFAULT_PUBLIC_SITE_CONFIG.footerTagline;

  const socialLinks = [
    cfg.socialTwitter
      ? {
          label: "X / Twitter",
          href: cfg.socialTwitter,
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg>
          ),
        }
      : null,
    cfg.socialInstagram
      ? {
          label: "Instagram",
          href: cfg.socialInstagram,
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
          ),
        }
      : null,
    cfg.socialYoutube
      ? {
          label: "YouTube",
          href: cfg.socialYoutube,
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>
          ),
        }
      : null,
    cfg.socialDiscord
      ? {
          label: "Discord",
          href: cfg.socialDiscord,
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
          ),
        }
      : null,
  ].filter(Boolean) as { label: string; href: string; icon: React.ReactNode }[];

  return (
    <footer className="bg-black border-t border-white/5 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
        <div className="col-span-1 md:col-span-2">
          <Link href="/" className="text-2xl font-bold tracking-widest uppercase text-white mb-6 inline-block">
            <span className="text-brand-accent">O</span>neFrame
          </Link>
          <p className="text-gray-400 max-w-sm mb-6">
            {tagline}
          </p>
          {socialLinks.length > 0 && (
            <div className="flex gap-4 text-gray-400">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                  aria-label={social.label}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4 className="text-white font-semibold uppercase tracking-wider mb-6">Explore</h4>
          <ul className="space-y-3">
            <li><Link href="/" prefetch={false} className="text-gray-400 hover:text-white transition-colors">Home</Link></li>
            <li><Link href="/projects" prefetch={false} className="text-gray-400 hover:text-white transition-colors">Projects</Link></li>
            <li><Link href="/services" prefetch={false} className="text-gray-400 hover:text-white transition-colors">Services</Link></li>
            <li><Link href="/about" prefetch={false} className="text-gray-400 hover:text-white transition-colors">About Us</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold uppercase tracking-wider mb-6">Contact</h4>
          <ul className="space-y-3">
            <li className="text-gray-400">{address}</li>
            <li>
              <a
                href={`mailto:${email}`}
                className="text-gray-400 hover:text-white transition-colors break-all"
              >
                {email}
              </a>
            </li>
            {phone && (
              <li>
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                  className="text-gray-400 hover:text-white transition-colors font-mono text-sm"
                >
                  {phone}
                </a>
              </li>
            )}
            <li><Link href="/#contact" prefetch={false} className="text-brand-accent font-medium hover:text-white transition-colors">Start a Project</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 border-t border-white/10 pt-8 flex flex-col gap-4 md:flex-row justify-between items-center text-sm text-gray-500">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 text-center sm:text-left">
          <p>© {new Date().getFullYear()} OneFrame Studios. All rights reserved.</p>
          <span className="hidden sm:inline text-white/20">•</span>
          <p className="text-xs text-gray-500">
            Built by{" "}
            <a
              href="https://github.com/kingplayz1"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-300 hover:text-white underline decoration-white/20 underline-offset-4 transition-colors font-medium"
            >
              Kingplayz. aka Prince Bhakta
            </a>
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/privacy-policy" prefetch={false} className="hover:text-white transition-colors">Privacy Policy</Link>
          <Link href="/terms-of-service" prefetch={false} className="hover:text-white transition-colors">Terms of Service</Link>
        </div>
      </div>
    </footer>
  );
}
