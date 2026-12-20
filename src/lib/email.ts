import { MailtrapClient } from "mailtrap";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return typeof email === "string" && EMAIL_RE.test(email.trim()) && email.trim().length <= 254;
}

export function escapeHtml(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function plainTextToHtmlParagraphs(text: string): string {
  return escapeHtml(text)
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 12px;color:#1f2937;font-size:14px;line-height:1.6;">${block.replace(
          /\n/g,
          "<br/>"
        )}</p>`
    )
    .join("");
}

export interface StudioEmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
  category?: string;
}

export interface StudioEmailResult {
  sent: boolean;
  mode: "mailtrap" | "preview";
  message?: string;
}

export async function sendStudioEmail(payload: StudioEmailPayload): Promise<StudioEmailResult> {
  const token = process.env.MAILTRAP_TOKEN?.trim();
  if (!token) {
    return {
      sent: false,
      mode: "preview",
      message: "MAILTRAP_TOKEN is not configured. Message saved to history only.",
    };
  }

  try {
    const client = new MailtrapClient({ token });
    await client.send({
      from: {
        email: process.env.MAILTRAP_SENDER_EMAIL?.trim() || "no-reply@oneframestudios.com",
        name: process.env.MAILTRAP_SENDER_NAME?.trim() || "OneFrame Studios",
      },
      to: [{ email: payload.to.trim() }],
      subject: payload.subject.trim(),
      text: payload.text,
      html: payload.html,
      category: payload.category || "studio-admin",
    });

    return {
      sent: true,
      mode: "mailtrap",
      message: `Email delivered to ${payload.to.trim()}`,
    };
  } catch (err) {
    console.error("Mailtrap send error:", err);
    return {
      sent: false,
      mode: "preview",
      message: "Mailtrap rejected or failed the send request. Entry logged safely in history.",
    };
  }
}

export function wrapEmailLayout(title: string, bodyHtml: string, footerNote?: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
    <div style="background:#090C12;padding:20px 28px;border-bottom:3px solid #007fd4;">
      <div style="font-size:16px;font-weight:700;color:#ffffff;letter-spacing:-0.01em;">OneFrame Studios</div>
      <div style="font-size:12px;color:#9ca3af;margin-top:2px;">Every story, down to the last frame.</div>
    </div>
    <div style="padding:28px;">
      ${bodyHtml}
    </div>
    <div style="padding:16px 28px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:11px;color:#6b7280;">
      ${escapeHtml(footerNote || "Sent from OneFrame Studios · https://oneframestudios.com")}
    </div>
  </div>
</body>
</html>`;
}
