import { NextRequest, NextResponse } from "next/server";
import { verifyEmailAddress } from "@/lib/email-verifier";

// Lightweight per-instance rate limit (40 lookups / min per IP)
const rateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (rateMap.size > 1000) {
      const oldest = rateMap.keys().next().value;
      if (oldest) rateMap.delete(oldest);
    }
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 40;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { valid: false, status: "unverified", message: "Too many verification checks. Wait a moment and try again." },
      { status: 429 }
    );
  }

  let body: { email?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { valid: false, status: "invalid", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (typeof body?.email !== "string") {
    return NextResponse.json(
      { valid: false, status: "invalid", message: "Please provide an email address." },
      { status: 400 }
    );
  }

  const result = await verifyEmailAddress(body.email);
  return NextResponse.json(result);
}
