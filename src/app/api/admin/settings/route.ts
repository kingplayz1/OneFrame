import prisma from "@/database/prisma";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth-guard";
import { enforceSuperAdminInString, isSafeHttpUrl } from "@/lib/admin/super-admin";

// GET: fetch contact config + page content (strictly requires verified ADMIN session)
export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const [config, contentBlock] = await Promise.all([
      prisma.siteConfig.findUnique({ where: { key: "contact" } }),
      prisma.contentBlock.findUnique({ where: { key: "site.pages_content" } }).catch(() => null),
    ]);
    const extra =
      contentBlock?.content && typeof contentBlock.content === "object" && !Array.isArray(contentBlock.content)
        ? (contentBlock.content as Record<string, unknown>)
        : {};
    return NextResponse.json({
      ...(config ?? {}),
      footerTagline: typeof extra.footerTagline === "string" ? extra.footerTagline : "",
      socialTwitter: typeof extra.socialTwitter === "string" ? extra.socialTwitter : "",
      aboutHeading: typeof extra.aboutHeading === "string" ? extra.aboutHeading : "",
      aboutBody: typeof extra.aboutBody === "string" ? extra.aboutBody : "",
      adminDiscordIds: enforceSuperAdminInString(config?.adminDiscordIds),
    });
  } catch (err) {
    console.error("GET /api/admin/settings error:", err);
    return NextResponse.json({}, { status: 500 });
  }
}

// POST: upsert contact config + optional Pages & Content fields (preserves immutable Super Admin Discord ID)
export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const data = (await req.json()) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v.trim() || null : null);
    const safeUrl = (v: unknown) => {
      const s = str(v);
      if (!s) return null;
      return isSafeHttpUrl(s) ? s : null;
    };

    const existing = await prisma.siteConfig.findUnique({ where: { key: "contact" } }).catch(() => null);

    // Only update adminDiscordIds when explicitly supplied, always keeping the locked Super Admin ID
    const rawAdminIds =
      typeof data.adminDiscordIds === "string"
        ? data.adminDiscordIds
        : existing?.adminDiscordIds ?? null;
    const protectedAdminIds = enforceSuperAdminInString(rawAdminIds);

    const payload = {
      address: "address" in data ? str(data.address) : existing?.address ?? null,
      contactEmail: "contactEmail" in data ? str(data.contactEmail) : existing?.contactEmail ?? null,
      phone: "phone" in data ? str(data.phone) : existing?.phone ?? null,
      discordUrl: "discordUrl" in data ? safeUrl(data.discordUrl) : existing?.discordUrl ?? null,
      discordLabel: "discordLabel" in data ? str(data.discordLabel) : existing?.discordLabel ?? null,
      instagramUrl: "instagramUrl" in data ? safeUrl(data.instagramUrl) : existing?.instagramUrl ?? null,
      instagramLabel: "instagramLabel" in data ? str(data.instagramLabel) : existing?.instagramLabel ?? null,
      youtubeUrl: "youtubeUrl" in data ? safeUrl(data.youtubeUrl) : existing?.youtubeUrl ?? null,
      youtubeLabel: "youtubeLabel" in data ? str(data.youtubeLabel) : existing?.youtubeLabel ?? null,
      adminDiscordIds: protectedAdminIds,
    };

    const config = await prisma.siteConfig.upsert({
      where: { key: "contact" },
      update: payload,
      create: {
        key: "contact",
        ...payload,
      },
    });

    // Save Pages & Content extra fields in ContentBlock (no Prisma migration needed)
    const hasExtraContent =
      "footerTagline" in data ||
      "socialTwitter" in data ||
      "aboutHeading" in data ||
      "aboutBody" in data;

    if (hasExtraContent) {
      const existingBlock = await prisma.contentBlock
        .findUnique({ where: { key: "site.pages_content" } })
        .catch(() => null);
      const prevExtra =
        existingBlock?.content && typeof existingBlock.content === "object" && !Array.isArray(existingBlock.content)
          ? (existingBlock.content as Record<string, unknown>)
          : {};

      const nextExtra = {
        footerTagline:
          "footerTagline" in data
            ? (str(data.footerTagline) ?? "")
            : typeof prevExtra.footerTagline === "string"
              ? prevExtra.footerTagline
              : "",
        socialTwitter:
          "socialTwitter" in data
            ? (safeUrl(data.socialTwitter) ?? "")
            : typeof prevExtra.socialTwitter === "string"
              ? prevExtra.socialTwitter
              : "",
        aboutHeading:
          "aboutHeading" in data
            ? (str(data.aboutHeading) ?? "")
            : typeof prevExtra.aboutHeading === "string"
              ? prevExtra.aboutHeading
              : "",
        aboutBody:
          "aboutBody" in data
            ? (str(data.aboutBody) ?? "")
            : typeof prevExtra.aboutBody === "string"
              ? prevExtra.aboutBody
              : "",
      };

      await prisma.contentBlock.upsert({
        where: { key: "site.pages_content" },
        update: {
          content: nextExtra,
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
        create: {
          key: "site.pages_content",
          page: "global",
          type: "JSON",
          content: nextExtra,
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      });
    }

    // Revalidate public pages so Footer, Home Initiate Contact, /contact, and /about update immediately
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/contact");
    revalidatePath("/about");
    revalidatePath("/services");
    revalidatePath("/projects");

    return NextResponse.json({
      ...config,
      ok: true,
    });
  } catch (e) {
    console.error("SiteConfig update error:", e);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}
