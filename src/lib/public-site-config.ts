import prisma from "@/database/prisma";
import { isSafeHttpUrl } from "@/lib/admin/super-admin";
import {
  DEFAULT_PUBLIC_SITE_CONFIG,
  type PublicSiteConfig,
} from "@/lib/site-config-defaults";

export { DEFAULT_PUBLIC_SITE_CONFIG, type PublicSiteConfig };

function cleanStr(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cleanUrl(value: unknown): string {
  const s = cleanStr(value);
  if (!s) return "";
  return isSafeHttpUrl(s) ? s : "";
}

export async function getPublicSiteConfig(): Promise<PublicSiteConfig> {
  const config: PublicSiteConfig = { ...DEFAULT_PUBLIC_SITE_CONFIG };

  try {
    const [siteRow, contentRow] = await Promise.all([
      prisma.siteConfig.findUnique({ where: { key: "contact" } }).catch(() => null),
      prisma.contentBlock.findUnique({ where: { key: "site.pages_content" } }).catch(() => null),
    ]);

    if (siteRow) {
      if (cleanStr(siteRow.contactEmail)) config.contactEmail = cleanStr(siteRow.contactEmail);
      if (cleanStr(siteRow.phone)) config.contactPhone = cleanStr(siteRow.phone);
      if (cleanStr(siteRow.address)) config.contactAddress = cleanStr(siteRow.address);
      config.socialInstagram = cleanUrl(siteRow.instagramUrl);
      config.socialYoutube = cleanUrl(siteRow.youtubeUrl);
      config.socialDiscord = cleanUrl(siteRow.discordUrl);
    }

    if (contentRow?.content && typeof contentRow.content === "object" && !Array.isArray(contentRow.content)) {
      const extra = contentRow.content as Record<string, unknown>;
      if (cleanStr(extra.footerTagline)) config.footerTagline = cleanStr(extra.footerTagline);
      if (cleanUrl(extra.socialTwitter)) config.socialTwitter = cleanUrl(extra.socialTwitter);
      if (cleanStr(extra.aboutHeading)) config.aboutHeading = cleanStr(extra.aboutHeading);
      if (cleanStr(extra.aboutBody)) config.aboutBody = cleanStr(extra.aboutBody);
    }
  } catch {
    // Graceful fallback to studio defaults when DB is unavailable
  }

  return config;
}
