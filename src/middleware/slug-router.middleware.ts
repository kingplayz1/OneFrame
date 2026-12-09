import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

/**
 * Slug Router Middleware
 *
 * Handles dynamic URL slug routing and redirect management.
 * Checks for redirects first, then for slug matches.
 */

export async function slugRouterMiddleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip static files, API routes, and known paths
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/static/") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/robots") ||
    pathname.startsWith("/sitemap") ||
    pathname.includes(".") // files with extensions
  ) {
    return NextResponse.next()
  }

  // Skip admin routes (they have their own protection)
  if (pathname.startsWith("/admin")) {
    return NextResponse.next()
  }

  // Skip known public routes
  const publicRoutes = ["/", "/about", "/contact", "/services", "/projects", "/team"]
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next()
  }

  try {
    // Call the slug router API to check for redirects or slug matches
    const apiUrl = new URL("/api/slug-router", request.url)
    apiUrl.searchParams.set("path", pathname)

    const response = await fetch(apiUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      return NextResponse.next()
    }

    const data = await response.json()

    if (data.type === "redirect") {
      // Create a 301 redirect response
      const redirectUrl = new URL(`/${data.redirect.newSlug}`, request.url)
      return NextResponse.redirect(redirectUrl, data.redirect.redirectType)
    }

    if (data.type === "slug-match") {
      // Rewrite to the actual page based on entity type
      const { entityType, entityId } = data.slug

      let rewritePath = ""
      switch (entityType) {
        case "Product":
          rewritePath = `/products/${entityId}`
          break
        case "Blog":
          rewritePath = `/blog/${entityId}`
          break
        case "Page":
          rewritePath = `/pages/${entityId}`
          break
        case "Category":
          rewritePath = `/categories/${entityId}`
          break
        case "Editor":
          rewritePath = `/team/${entityId}`
          break
        case "Project":
          rewritePath = `/projects/${entityId}`
          break
        default:
          return NextResponse.next()
      }

      // Rewrite internally while keeping the original URL in the browser
      const rewriteUrl = new URL(rewritePath, request.url)
      return NextResponse.rewrite(rewriteUrl)
    }
  } catch (error) {
    console.error("Slug router middleware error:", error)
  }

  // No match found, continue to next middleware or 404
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - robots.txt, sitemap.xml
     * - admin (admin routes)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|admin).*)",
  ],
}