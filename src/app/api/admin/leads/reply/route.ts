import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  escapeHtml,
  isValidEmail,
  plainTextToHtmlParagraphs,
  sendStudioEmail,
  wrapEmailLayout,
} from "@/lib/email";

export async function POST(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  let body: {
    leadId?: string;
    leadName?: string;
    toEmail?: string;
    subject?: string;
    message?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const toEmail = String(body.toEmail ?? "").trim();
  const subject = String(body.subject ?? "").trim();
  const message = String(body.message ?? "").trim();
  const leadName = String(body.leadName ?? "").trim();
  const leadId = String(body.leadId ?? "").trim();

  if (!isValidEmail(toEmail)) {
    return NextResponse.json({ error: "Please provide a valid recipient email address." }, { status: 400 });
  }
  if (!subject || subject.length > 200) {
    return NextResponse.json({ error: "Subject is required (max 200 characters)." }, { status: 400 });
  }
  if (!message || message.length > 10000) {
    return NextResponse.json({ error: "Message body is required (max 10,000 characters)." }, { status: 400 });
  }

  const greeting = leadName ? `<p style="margin:0 0 12px;color:#111827;font-size:14px;font-weight:600;">Hi ${escapeHtml(leadName)},</p>` : "";
  const html = wrapEmailLayout(
    subject,
    `${greeting}${plainTextToHtmlParagraphs(message)}`,
    "Reply directly to this email or reach us at https://oneframestudios.com/contact"
  );

  const emailResult = await sendStudioEmail({
    to: toEmail,
    subject,
    text: message,
    html,
    category: "lead-reply",
  });

  // Best-effort DB status sync when DATABASE_URL is configured
  if (process.env.DATABASE_URL && leadId) {
    try {
      await prisma.contactSubmission.updateMany({
        where: { id: leadId },
        data: { status: "REPLIED" },
      });
    } catch (dbErr) {
      console.error("Lead DB reply sync skipped:", dbErr);
    }
  }

  const replyRecord = {
    id: `rpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    toEmail,
    subject,
    body: message,
    sentAt: new Date().toISOString(),
    status: emailResult.sent ? ("Sent" as const) : ("Logged (No Mailtrap)" as const),
  };

  return NextResponse.json({
    ok: true,
    sent: emailResult.sent,
    mode: emailResult.mode,
    message: emailResult.message,
    replyRecord,
  });
}
