import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  isValidEmail,
  plainTextToHtmlParagraphs,
  sendStudioEmail,
  wrapEmailLayout,
} from "@/lib/email";

export async function POST(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  let body: { id?: unknown; email?: unknown; subject?: unknown; message?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject =
    typeof body.subject === "string" && body.subject.trim()
      ? body.subject.trim().slice(0, 200)
      : "Re: Your OneFrame Studios Inquiry";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Please provide a valid recipient email address." }, { status: 400 });
  }
  if (!message || message.length > 10000) {
    return NextResponse.json({ error: "Message body is required (max 10,000 characters)." }, { status: 400 });
  }

  const result = await sendStudioEmail({
    to: email,
    subject,
    text: message,
    html: wrapEmailLayout(
      subject,
      plainTextToHtmlParagraphs(message),
      "Reply directly to this email or reach us at https://oneframestudios.com/contact"
    ),
    category: "contact-reply",
  });

  if (id && process.env.DATABASE_URL) {
    try {
      await prisma.contactSubmission.updateMany({
        where: { id },
        data: { status: "REPLIED" },
      });
    } catch (dbErr) {
      console.error("Contact reply DB status sync skipped:", dbErr);
    }
  }

  return NextResponse.json({
    success: true,
    sent: result.sent,
    simulated: !result.sent,
    mode: result.mode,
    message: result.message,
  });
}
