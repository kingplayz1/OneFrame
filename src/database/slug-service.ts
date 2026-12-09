/**
 * Database Service for URL Slug & Redirect Management
 *
 * Handles all database operations for the slug management system:
 * - Slug creation, lookup, and conflict checking
 * - Redirect management (301/302/307)
 * - Status-based queries (active/archived)
 */

import prisma from "./prisma"

export type SlugEntityType =
  | "Product"
  | "Blog"
  | "Page"
  | "Category"
  | "Editor"
  | "Project"

export type SlugStatus = "active" | "archived"

export type RedirectType = 301 | 302 | 307

export interface SlugRecord {
  id: string
  slug: string
  entityType: SlugEntityType
  entityId: string
  status: SlugStatus
  createdAt: Date
  updatedAt: Date | undefined
}

export interface RedirectRecord {
  id: string
  oldSlug: string
  newSlug: string
  redirectType: RedirectType
  status: SlugStatus
  createdAt: Date
  updatedAt: Date | undefined
}

/**
 * Check if a slug already exists in the database
 *
 * @param slug The slug to check
 * @param entityType Optional entity type to narrow the search
 * @returns True if slug exists, false otherwise
 */
export async function slugExists(slug: string, entityType?: SlugEntityType): Promise<boolean> {
  const where: any = { slug }
  if (entityType) {
    where.entityType = entityType
  }
  const count = await prisma.urlSlug.count({ where })
  return count > 0
}

/**
 * Check if a slug exists for a specific entity (entity_id)
 *
 * @param slug The slug to check
 * @param entityType The entity type (e.g., "Product", "Blog")
 * @param entityId The entity's ID
 * @returns True if slug exists for this entity, false otherwise
 */
export async function slugExistsForEntity(
  slug: string,
  entityType: SlugEntityType,
  entityId: string
): Promise<boolean> {
  const count = await prisma.urlSlug.count({
    where: {
      slug,
      entityType,
      entityId,
    },
  })
  return count > 0
}

/**
 * Get a slug record by slug value
 *
 * @param slug The slug to look up
 * @returns The slug record or null if not found
 */
export async function getSlugByValue(slug: string): Promise<SlugRecord | null> {
  const record = await prisma.urlSlug.findUnique({
    where: { slug },
  })

  if (!record) return null

  return {
    id: record.id,
    slug: record.slug,
    entityType: record.entityType as SlugEntityType,
    entityId: record.entityId,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Get a slug record by entity type and ID
 *
 * @param entityType The entity type (e.g., "Product", "Blog")
 * @param entityId The entity's ID
 * @returns The slug record or null if not found
 */
export async function getSlugByEntity(
  entityType: SlugEntityType,
  entityId: string
): Promise<SlugRecord | null> {
  const record = await prisma.urlSlug.findFirst({
    where: {
      entityType,
      entityId,
      status: "active",
    },
  })

  if (!record) return null

  return {
    id: record.id,
    slug: record.slug,
    entityType: record.entityType as SlugEntityType,
    entityId: record.entityId,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Create a new slug record
 *
 * @param slug The slug value
 * @param entityType The entity type
 * @param entityId The entity's ID
 * @returns The created slug record
 */
export async function createSlug(
  slug: string,
  entityType: SlugEntityType,
  entityId: string
): Promise<SlugRecord> {
  // First, ensure the slug doesn't already exist
  const exists = await slugExists(slug, entityType)
  if (exists) {
    throw new Error(`Slug "${slug}" already exists for entity type "${entityType}"`)
  }

  const record = await prisma.urlSlug.create({
    data: {
      slug,
      entityType,
      entityId,
      status: "active",
    },
  })

  return {
    id: record.id,
    slug: record.slug,
    entityType: record.entityType as SlugEntityType,
    entityId: record.entityId,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Update a slug record's status (archive/unarchive)
 *
 * @param slugId The slug record ID
 * @param status The new status ("active" or "archived")
 * @returns The updated slug record
 */
export async function updateSlugStatus(
  slugId: string,
  status: SlugStatus
): Promise<SlugRecord> {
  const record = await prisma.urlSlug.update({
    where: { id: slugId },
    data: { status },
  })

  return {
    id: record.id,
    slug: record.slug,
    entityType: record.entityType as SlugEntityType,
    entityId: record.entityId,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Delete/soft-delete a slug record (set to archived)
 *
 * @param slugId The slug record ID
 * @returns The updated slug record
 */
export async function archiveSlug(slugId: string): Promise<SlugRecord> {
  return await updateSlugStatus(slugId, "archived")
}

/**
 * Create a new URL redirect record
 *
 * @param oldSlug The old URL slug
 * @param newSlug The new URL slug
 * @param redirectType The redirect type (301, 302, or 307)
 * @returns The created redirect record
 */
export async function createRedirect(
  oldSlug: string,
  newSlug: string,
  redirectType: RedirectType = 301
): Promise<RedirectRecord> {
  // Validate redirect type
  if (![301, 302, 307].includes(redirectType)) {
    throw new Error(`Invalid redirect type: ${redirectType}. Must be 301, 302, or 307.`)
  }

  // Check if old_slug already has a redirect
  const existing = await prisma.urlRedirect.findUnique({
    where: { oldSlug },
  })

  if (existing) {
    // Update existing redirect
    const record = await prisma.urlRedirect.update({
      where: { oldSlug },
      data: {
        newSlug,
        redirectType,
        status: "active",
        updatedAt: new Date(),
      },
    })

    return {
      id: record.id,
      oldSlug: record.oldSlug,
      newSlug: record.newSlug,
      redirectType: record.redirectType as RedirectType,
      status: record.status as SlugStatus,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt ?? undefined,
    }
  }

  const record = await prisma.urlRedirect.create({
    data: {
      oldSlug,
      newSlug,
      redirectType,
      status: "active",
    },
  })

  return {
    id: record.id,
    oldSlug: record.oldSlug,
    newSlug: record.newSlug,
    redirectType: record.redirectType as RedirectType,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Get a redirect record by old slug
 *
 * @param oldSlug The old URL slug
 * @returns The redirect record or null if not found
 */
export async function getRedirectByOldSlugFn(oldSlug: string): Promise<RedirectRecord | null> {
  const record = await prisma.urlRedirect.findUnique({
    where: { oldSlug },
  })

  if (!record) return null

  return {
    id: record.id,
    oldSlug: record.oldSlug,
    newSlug: record.newSlug,
    redirectType: record.redirectType as RedirectType,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Get all active redirects
 *
 * @returns Array of active redirect records
 */
export async function getAllRedirects(): Promise<RedirectRecord[]> {
  const records = await prisma.urlRedirect.findMany({
    where: { status: "active" },
    orderBy: { createdAt: "desc" },
  })

  return records.map(record => ({
    id: record.id,
    oldSlug: record.oldSlug,
    newSlug: record.newSlug,
    redirectType: record.redirectType as RedirectType,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }))
}

/**
 * Archive a redirect (soft delete)
 *
 * @param oldSlug The old slug to archive
 * @returns The updated redirect record
 */
export async function archiveRedirectFn(oldSlug: string): Promise<RedirectRecord> {
  const record = await prisma.urlRedirect.update({
    where: { oldSlug },
    data: { status: "archived" },
  })

  return {
    id: record.id,
    oldSlug: record.oldSlug,
    newSlug: record.newSlug,
    redirectType: record.redirectType as RedirectType,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }
}

/**
 * Get all active slugs for a specific entity type
 *
 * @param entityType The entity type to filter by
 * @returns Array of active slug records
 */
export async function getSlugsByEntityType(entityType: SlugEntityType): Promise<SlugRecord[]> {
  const records = await prisma.urlSlug.findMany({
    where: {
      entityType,
      status: "active",
    },
    orderBy: { createdAt: "desc" },
  })

  return records.map(record => ({
    id: record.id,
    slug: record.slug,
    entityType: record.entityType as SlugEntityType,
    entityId: record.entityId,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }))
}

/**
 * Get all slugs for a specific entity ID (across all entity types)
 *
 * @param entityId The entity's ID
 * @returns Array of slug records for this entity
 */
export async function getSlugsByEntityId(entityId: string): Promise<SlugRecord[]> {
  const records = await prisma.urlSlug.findMany({
    where: { entityId },
    orderBy: { createdAt: "desc" },
  })

  return records.map(record => ({
    id: record.id,
    slug: record.slug,
    entityType: record.entityType as SlugEntityType,
    entityId: record.entityId,
    status: record.status as SlugStatus,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt ?? undefined,
  }))
}

/**
 * Health check - verify database connection and models
 *
 * @returns Boolean indicating if the service is healthy
 */
export async function healthCheck(): Promise<boolean> {
  try {
    // Use a simple find operation for MongoDB health check
    await prisma.urlSlug.findFirst()
    return true
  } catch {
    return false
  }
}

export default {
  slugExists,
  slugExistsForEntity,
  getSlugByValue,
  getSlugByEntity,
  createSlug,
  updateSlugStatus,
  archiveSlug,
  createRedirect,
  getRedirectByOldSlugFn,
  getAllRedirects,
  archiveRedirectFn,
  getSlugsByEntityType,
  getSlugsByEntityId,
  healthCheck,
}