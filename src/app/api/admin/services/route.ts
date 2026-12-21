import prisma from "@/database/prisma";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  sanitizePackagesList,
  sanitizeServicesList,
} from "@/lib/services-catalog-defaults";
import { SERVICES_CONTENT_BLOCK_KEY } from "@/lib/public-services-catalog";

function extractStoredCatalog(content: unknown) {
  const obj =
    content && typeof content === "object" && !Array.isArray(content)
      ? (content as Record<string, unknown>)
      : {};
  const services = sanitizeServicesList(obj.services);
  const packages = sanitizePackagesList(obj.packages);
  return {
    services: services !== null ? services : DEFAULT_SERVICES,
    packages: packages !== null ? packages : DEFAULT_PACKAGES,
  };
}

// GET: fetch live services & packages catalog (strictly requires verified ADMIN session; returns stealth 404 otherwise)
export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const existing = await prisma.contentBlock
      .findUnique({ where: { key: SERVICES_CONTENT_BLOCK_KEY } })
      .catch(() => null);
    const catalog = extractStoredCatalog(existing?.content);
    return NextResponse.json({
      ok: true,
      ...catalog,
    });
  } catch (err) {
    console.error("GET /api/admin/services error:", err);
    return NextResponse.json({ error: "Failed to load services catalog" }, { status: 500 });
  }
}

// POST: save updated services and/or packages catalog to ContentBlock and revalidate public /services
export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const existing = await prisma.contentBlock
      .findUnique({ where: { key: SERVICES_CONTENT_BLOCK_KEY } })
      .catch(() => null);
    const current = extractStoredCatalog(existing?.content);

    const hasServices = "services" in body;
    const hasPackages = "packages" in body;

    if (!hasServices && !hasPackages) {
      return NextResponse.json(
        { error: "Provide services or packages array to update" },
        { status: 400 }
      );
    }

    let nextServices = current.services;
    let nextPackages = current.packages;

    if (hasServices) {
      const sanitized = sanitizeServicesList(body.services);
      if (sanitized === null) {
        return NextResponse.json({ error: "Invalid services payload" }, { status: 400 });
      }
      nextServices = sanitized.map((s, idx) => ({ ...s, displayOrder: idx + 1 }));
    }

    if (hasPackages) {
      const sanitized = sanitizePackagesList(body.packages);
      if (sanitized === null) {
        return NextResponse.json({ error: "Invalid packages payload" }, { status: 400 });
      }
      nextPackages = sanitized;
    }

    const nextContent = {
      services: nextServices,
      packages: nextPackages,
    };

    await prisma.contentBlock.upsert({
      where: { key: SERVICES_CONTENT_BLOCK_KEY },
      update: {
        content: JSON.parse(JSON.stringify(nextContent)),
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
      create: {
        key: SERVICES_CONTENT_BLOCK_KEY,
        page: "services",
        type: "JSON",
        content: JSON.parse(JSON.stringify(nextContent)),
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    revalidatePath("/services");
    revalidatePath("/");
    revalidatePath("/contact");
    revalidatePath("/admin/services");
    revalidatePath("/admin/packages");

    return NextResponse.json({
      ok: true,
      services: nextServices,
      packages: nextPackages,
    });
  } catch (err) {
    console.error("POST /api/admin/services error:", err);
    return NextResponse.json({ error: "Failed to save services catalog" }, { status: 500 });
  }
}
