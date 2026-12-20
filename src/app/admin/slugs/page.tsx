/**
 * Admin Slugs Page
 *
 * Server component that renders the slug management page.
 * Protected by NextAuth admin role check.
 */

import { auth } from "@/auth"
import { redirect } from "next/navigation"
import SlugManagementClient from "./SlugManagementClient"

export default async function SlugsAdminPage() {
  if (process.env.ADMIN_AUTH_REQUIRED === "true") {
    const session = await auth()

    // Check if user is authenticated and has ADMIN role
    // Note: role is added to session in auth.ts callbacks
    const userRole = (session?.user as { role?: string } | undefined)?.role
    if (!session?.user || userRole !== "ADMIN") {
      redirect("/")
    }
  }

  return <SlugManagementClient />
}
