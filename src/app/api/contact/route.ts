import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/auth";
import {
  escapeHtml,
  plainTextToHtmlParagraphs,
  sendStudioEmail,
  wrapEmailLayout,
} from "@/lib/email";
import { verifyEmailAddress } from "@/lib/email-verifier";

const ALLOWED_SERVICES = new Set([
  "gaming",
  "cinematic",
  "shorts",
  "highlights",
  "color-vfx",
  "motion",
  "branding",
  "streamer-pack",
  "retainer",
  "other",
]);

function cleanSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, maxLen);
}

function cleanMultiLine(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

export async function POST(req: NextRequest) {
  let raw: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  // Honeypot field for simple bot mitigation
  const website = cleanSingleLine(raw.website, 200);
  if (website) {
    return NextResponse.json({ success: true, referenceId: "OF-OK" });
  }

  const name = cleanSingleLine(raw.name, 120);
  const email = cleanSingleLine(raw.email, 254).toLowerCase();
  const rawService = cleanSingleLine(raw.service, 40).toLowerCase();
  const service = ALLOWED_SERVICES.has(rawService) ? rawService : "";
  const budget = cleanSingleLine(raw.budget, 80);
  const timeline = cleanSingleLine(raw.timeline, 80);
  const rawDetails = cleanMultiLine(raw.details, 4000);

  if (name.length < 2) {
    return NextResponse.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
  }
  const emailCheck = await verifyEmailAddress(email);
  if (!emailCheck.valid) {
    return NextResponse.json(
      {
        error: emailCheck.message,
        emailStatus: emailCheck.status,
        suggestion: emailCheck.suggestion,
      },
      { status: 400 }
    );
  }
  if (rawDetails.length < 10) {
    return NextResponse.json(
      { error: "Please share at least a short project brief (10+ characters)." },
      { status: 400 }
    );
  }

  const metaLines = [
    service ? `Service: ${service}` : null,
    budget ? `Budget: ${budget}` : null,
    timeline ? `Timeline: ${timeline}` : null,
  ].filter(Boolean);

  const combinedDetails =
    metaLines.length > 0 ? `${metaLines.join(" | ")}\n\n${rawDetails}` : rawDetails;

  let savedId: string | null = null;
  if (process.env.DATABASE_URL) {
    try {
      const submission = await prisma.contactSubmission.create({
        data: {
          name,
          email,
          details: combinedDetails,
          status: "UNREAD",
        },
      });
      savedId = submission.id;
    } catch (dbError) {
      console.error("Contact DB save error:", dbError);
    }
  }

  const studioInbox =
    process.env.CONTACT_NOTIFICATION_EMAIL?.trim() ||
    process.env.MAILTRAP_SENDER_EMAIL?.trim() ||
    "Saifullahkhan0994@gmail.com";

  const bodyHtml = `
    <h2 style="margin:0 0 12px;color:#0f172a;font-size:18px;font-weight:700;">New Project Inquiry</h2>
    <table style="width:100%;border-collapse:collapse;margin:0 0 18px;font-size:13px;color:#334155;">
      <tr><td style="padding:6px 0;font-weight:600;width:110px;">Client</td><td style="padding:6px 0;">${escapeHtml(name)}</td></tr>
      <tr><td style="padding:6px 0;font-weight:600;">Reply Email</td><td style="padding:6px 0;">${escapeHtml(email)}</td></tr>
      ${service ? `<tr><td style="padding:6px 0;font-weight:600;">Service</td><td style="padding:6px 0;">${escapeHtml(service)}</td></tr>` : ""}
      ${budget ? `<tr><td style="padding:6px 0;font-weight:600;">Budget</td><td style="padding:6px 0;">${escapeHtml(budget)}</td></tr>` : ""}
      ${timeline ? `<tr><td style="padding:6px 0;font-weight:600;">Timeline</td><td style="padding:6px 0;">${escapeHtml(timeline)}</td></tr>` : ""}
    </table>
    <div style="border-top:1px solid #e5e7eb;padding-top:14px;">
      <div style="font-size:12px;font-weight:600;color:#64748b;margin-bottom:8px;">Project Brief</div>
      ${plainTextToHtmlParagraphs(rawDetails)}
    </div>
  `;

  const emailResult = await sendStudioEmail({
    to: studioInbox,
    subject: `New Inquiry from ${name}${service ? ` (${service})` : ""}`,
    text: `New project inquiry\n\nName: ${name}\nEmail: ${email}\n${metaLines.join("\n")}\n\n${rawDetails}`,
    html: wrapEmailLayout("New Project Inquiry", bodyHtml),
    category: "project-submission",
  });

  const referenceId =
    savedId || `OF-${Math.floor(100000 + Math.random() * 900000)}`;

  return NextResponse.json({
    success: true,
    id: referenceId,
    saved: Boolean(savedId),
    emailSent: emailResult.sent,
    mode: savedId || emailResult.sent ? "delivered" : "received",
    message:
      "Thanks — your project brief has been received. A producer will reply within 24 hours.",
  });
}
