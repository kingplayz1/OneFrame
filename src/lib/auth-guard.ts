import { NextResponse } from "next/server";
import { auth } from "@/auth";

const PORTAL_ALLOWED_ROLES = new Set(["ADMIN", "CLIENT", "EDITOR"]);

export function isAuthConfigured(): boolean {
  const discordConfigured = Boolean(
    process.env.DISCORD_CLIENT_ID?.trim() && process.env.DISCORD_CLIENT_SECRET?.trim()
  );
  const dbConfigured = Boolean(process.env.DATABASE_URL?.trim());
  return discordConfigured && dbConfigured;
}

export interface VerifiedSession {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    role: string;
  };
}

/**
 * Returns a verified server session only when authentication infrastructure
 * is configured and NextAuth validates the current request session.
 * Always fails closed (returns null) on any missing config or error.
 */
export async function getVerifiedSession(): Promise<VerifiedSession | null> {
  if (!isAuthConfigured()) return null;
  try {
    const session = await auth();
    const user = session?.user as
      | { id?: string; name?: string | null; email?: string | null; role?: string }
      | undefined;
    if (!session || !user?.id) return null;
    return {
      user: {
        id: user.id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: typeof user.role === "string" ? user.role : "USER",
      },
    };
  } catch {
    return null;
  }
}

export function hasAdminAccess(session: VerifiedSession | null): boolean {
  return Boolean(session && session.user.role === "ADMIN");
}

export function hasPortalAccess(session: VerifiedSession | null): boolean {
  return Boolean(session && PORTAL_ALLOWED_ROLES.has(session.user.role));
}

/**
 * Stealth API guard: returns a generic 404 response for unauthenticated or
 * unauthorized callers so private admin endpoints cannot be enumerated or abused.
 */
export async function requireAdminApi(): Promise<NextResponse | null> {
  const session = await getVerifiedSession();
  if (!hasAdminAccess(session)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return null;
}
