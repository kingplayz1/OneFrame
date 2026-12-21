import prisma from "@/database/prisma";
import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  sanitizePackagesList,
  sanitizeServicesList,
  type ServicesCatalogData,
} from "@/lib/services-catalog-defaults";

export const SERVICES_CONTENT_BLOCK_KEY = "site.services_catalog";

export async function getPublicServicesCatalog(): Promise<ServicesCatalogData> {
  try {
    const block = await prisma.contentBlock
      .findUnique({ where: { key: SERVICES_CONTENT_BLOCK_KEY } })
      .catch(() => null);

    if (block?.content && typeof block.content === "object" && !Array.isArray(block.content)) {
      const payload = block.content as Record<string, unknown>;
      const parsedServices = sanitizeServicesList(payload.services);
      const parsedPackages = sanitizePackagesList(payload.packages);

      return {
        services: parsedServices !== null ? parsedServices : DEFAULT_SERVICES,
        packages: parsedPackages !== null ? parsedPackages : DEFAULT_PACKAGES,
      };
    }
  } catch {
    // Graceful fallback to default catalog if DB is temporarily unreachable
  }

  return {
    services: DEFAULT_SERVICES,
    packages: DEFAULT_PACKAGES,
  };
}
