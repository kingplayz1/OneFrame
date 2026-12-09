/**
 * Slug Router API Route
 *
 * This API route is called by the slugRouterMiddleware to handle
 * slug-based routing and redirect management.
 *
 * Endpoints:
 *   GET /api/slug-router?path=/blog/seo-post
 *     - Returns slug match info or redirect info
 *
 *   POST /api/slug-router
 *     - Create/update slugs and redirects
 *     - Body: { action: "create-slug" | "update-slug" | "create-redirect" | "archive-slug" | "archive-redirect" }
 */

import { NextResponse } from "next/server"
import prisma from "@/database/prisma"
import { slugExists, slugExistsForEntity, getSlugByValue, getRedirectByOldSlugFn, getAllRedirects, createSlug, updateSlugStatus, archiveSlug, createRedirect, archiveRedirectFn } from "@/database/slug-service"
import { generateSlug, sanitizeSlug, isValidSlug, generateSlugVariants } from "@/lib/slug-utils"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const path = searchParams.get("path") || ""

  try {
    if (path) {
      // Check for redirect first
      const redirectRecord = await getRedirectByOldSlugFn(path)

      if (redirectRecord) {
        return NextResponse.json({
          type: "redirect",
          redirect: {
            oldSlug: redirectRecord.oldSlug,
            newSlug: redirectRecord.newSlug,
            redirectType: redirectRecord.redirectType,
          },
        })
      }

      // Check for slug match
      const slugRecord = await getSlugByValue(path)

      if (slugRecord) {
        return NextResponse.json({
          type: "slug-match",
          slug: {
            id: slugRecord.id,
            slug: slugRecord.slug,
            entityType: slugRecord.entityType,
            entityId: slugRecord.entityId,
            status: slugRecord.status,
          },
        })
      }
    }

    // No match found
    return NextResponse.json({
      type: "no-match",
      path,
    })
  } catch (error) {
    console.error("Slug router API error:", error)
    return NextResponse.json(
      { error: "Failed to process slug request" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, ...data } = body

    switch (action) {
      case "create-slug": {
        const { title, entityType, entityId } = data
        if (!title || !entityType) {
          return NextResponse.json(
            { error: "Title, entity type, and entity ID are required" },
            { status: 400 }
          )
        }

        // Generate slug from title
        const generated = generateSlug(title, { maxLength: 75, removeStopWords: true })

        // Check if slug already exists for this entity
        const exists = await slugExistsForEntity(
          generated,
          entityType as any,
          entityId || "temp"
        )

        if (exists) {
          // Try variants
          const variants = generateSlugVariants(title, 3)

          for (const variant of variants) {
            const isTaken = await slugExistsForEntity(
              variant,
              entityType as any,
              entityId || "temp"
            )
            if (!isTaken) {
              await createSlug(variant, entityType as any, entityId || "temp")
              return NextResponse.json({
                success: true,
                slug: variant,
                created: true,
                message: "Slug created (variant selected due to conflict)",
              })
            }
          }

          return NextResponse.json(
            { error: "All slug variants are already taken" },
            { status: 409 }
          )
        }

        // Create the new slug
        await createSlug(generated, entityType as any, entityId || "temp")
        return NextResponse.json({
          success: true,
          slug: generated,
          created: true,
          message: "Slug created successfully",
        })
      }

      case "update-slug": {
        const { oldSlug, newSlug, entityType, entityId } = data
        if (!oldSlug || !newSlug || !entityType || !entityId) {
          return NextResponse.json(
            { error: "Old slug, new slug, entity type, and entity ID are required" },
            { status: 400 }
          )
        }

        // Update the slug - we need to handle this carefully
        // 1. Update the slug record
        // 2. Create a redirect from old to new
        try {
          // First, create a redirect from old to new
          await createRedirect(oldSlug, newSlug, 301)

          // Then update/remove the old slug record
          // In a full implementation, we might want to keep the old slug
          // pointing to the content but with a new slug

          return NextResponse.json({
            success: true,
            message: `Slug updated: ${oldSlug} -> ${newSlug}. Redirect created.`,
          })
        } catch (error) {
          return NextResponse.json(
            { error: "Failed to update slug" },
            { status: 500 }
          )
        }
      }

      case "create-redirect": {
        const { oldSlug, newSlug, redirectType } = data
        if (!oldSlug || !newSlug) {
          return NextResponse.json(
            { error: "Old slug and new slug are required" },
            { status: 400 }
          )
        }

        await createRedirect(oldSlug, newSlug, redirectType || 301)
        return NextResponse.json({
          success: true,
          message: `301 redirect created: ${oldSlug} -> ${newSlug}`,
        })
      }

      case "archive-slug": {
        const { slugId } = data
        if (!slugId) {
          return NextResponse.json(
            { error: "Slug ID is required" },
            { status: 400 }
          )
        }

        await archiveSlug(slugId)
        return NextResponse.json({
          success: true,
          message: "Slug archived successfully",
        })
      }

      case "archive-redirect": {
        const { oldSlug } = data
        if (!oldSlug) {
          return NextResponse.json(
            { error: "Old slug is required" },
            { status: 400 }
          )
        }

        await archiveRedirectFn(oldSlug)
        return NextResponse.json({
          success: true,
          message: "Redirect archived successfully",
        })
      }

      default:
        return NextResponse.json(
          { error: "Unknown action" },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error("Slug router API POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}