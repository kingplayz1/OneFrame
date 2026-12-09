import type { NextConfig } from "next"
import { slugRouterMiddleware } from "@/middleware/slug-router.middleware"

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.vgy.me" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "yt3.ggpht.com" },
      { protocol: "https", hostname: "ui-avatars.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "cdn.discordapp.com" },
    ],
  },
}

// Configure Next.js rewrites for slug routing
// This maps incoming slug-based URLs to their internal handlers
const rewrites = () => {
  // Slug-based routes will be handled by the middleware
  // The slugRouterMiddleware will intercept and route accordingly
  return {
    // Catch-all slug routes - these will be handled by middleware
    // We use a pattern that the middleware can intercept
    src: "/:slug*",
    destination: "/api/slug-router/*",
  }
}

// Redirect rules configuration
const redirects = {
  // Source: old slug-based URLs
  // Destination: new slug-based URLs with 301 redirect
  // These are managed via the admin dashboard
  source: "/(.*)",
  has: [{ type: "header", key: "x-slug-target" }],
}

export default nextConfig
