import prisma from "@/database/prisma";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { enforceSuperAdminInString, isSafeHttpUrl } from "@/lib/admin/super-admin";

// GET: fetch contact config (strictly requires verified ADMIN session)
export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const config = await prisma.siteConfig.findUnique({ where: { key: "contact" } });
    return NextResponse.json({
      ...(config ?? {}),
      adminDiscordIds: enforceSuperAdminInString(config?.adminDiscordIds),
    });
  } catch (err) {
    console.error("GET /api/admin/settings error:", err);
    return NextResponse.json({}, { status: 500 });
  }
}

// POST: upsert contact config (enforces immutable Super Admin Discord ID)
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

    const protectedAdminIds = enforceSuperAdminInString(
      typeof data.adminDiscordIds === "string" ? data.adminDiscordIds : null
    );

    const payload = {
      address: str(data.address),
      contactEmail: str(data.contactEmail),
      phone: str(data.phone),
      discordUrl: safeUrl(data.discordUrl),
      discordLabel: str(data.discordLabel),
      instagramUrl: safeUrl(data.instagramUrl),
      instagramLabel: str(data.instagramLabel),
      youtubeUrl: safeUrl(data.youtubeUrl),
      youtubeLabel: str(data.youtubeLabel),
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
    return NextResponse.json(config);
  } catch (e) {
    console.error("SiteConfig update error:", e);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}
