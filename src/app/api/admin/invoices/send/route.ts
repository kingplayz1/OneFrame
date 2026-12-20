import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { escapeHtml, isValidEmail, sendStudioEmail, wrapEmailLayout } from "@/lib/email";
import { isSafeHttpUrl } from "@/lib/admin/super-admin";

interface LineItemInput {
  description: string;
  qty: number;
  rate: number;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  let body: {
    number?: string;
    clientName?: string;
    toEmail?: string;
    items?: LineItemInput[];
    discount?: number;
    taxPercent?: number;
    advancePaid?: number;
    dueDate?: string;
    paymentDetails?: string;
    paymentLink?: string;
    notes?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const toEmail = String(body.toEmail ?? "").trim();
  const number = String(body.number ?? "INV").trim();
  const clientName = String(body.clientName ?? "Client").trim();
  const dueDate = String(body.dueDate ?? "").trim();
  const paymentDetails = String(body.paymentDetails ?? "").trim();
  const rawPaymentLink = String(body.paymentLink ?? "").trim();
  const safePaymentLink = rawPaymentLink && isSafeHttpUrl(rawPaymentLink) ? rawPaymentLink : "";
  const notes = String(body.notes ?? "").trim();
  const discount = Math.max(0, Number(body.discount) || 0);
  const taxPercent = Math.max(0, Math.min(100, Number(body.taxPercent) || 0));
  const advancePaid = Math.max(0, Number(body.advancePaid) || 0);
  const items = Array.isArray(body.items)
    ? body.items
        .map((i) => ({
          description: String(i.description ?? "").trim(),
          qty: Math.max(0, Number(i.qty) || 0),
          rate: Math.max(0, Number(i.rate) || 0),
        }))
        .filter((i) => i.description)
    : [];

  if (!isValidEmail(toEmail)) {
    return NextResponse.json({ error: "Please provide a valid client email address." }, { status: 400 });
  }
  if (items.length === 0) {
    return NextResponse.json({ error: "Invoice must contain at least one line item." }, { status: 400 });
  }

  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Math.round((taxable * taxPercent) / 100);
  const total = taxable + taxAmount;
  const remaining = Math.max(0, total - advancePaid);

  const rowsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;">${escapeHtml(item.description)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151;text-align:center;">${item.qty}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151;text-align:right;">${escapeHtml(formatCurrency(item.rate))}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;font-weight:600;text-align:right;">${escapeHtml(formatCurrency(item.qty * item.rate))}</td>
      </tr>`
    )
    .join("");

  const paymentBlock =
    paymentDetails || safePaymentLink
      ? `<div style="margin-top:18px;padding:14px 16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;font-size:13px;color:#1e3a8a;line-height:1.6;">
          <strong>Payment Details</strong><br/>
          ${paymentDetails ? `${escapeHtml(paymentDetails).replace(/\n/g, "<br/>")}<br/>` : ""}
          ${
            safePaymentLink
              ? `<a href="${escapeHtml(safePaymentLink)}" style="display:inline-block;margin-top:8px;padding:8px 14px;background:#007fd4;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;font-size:12px;">Pay Now</a>`
              : ""
          }
        </div>`
      : "";

  const html = wrapEmailLayout(
    `Invoice ${number} — OneFrame Studios`,
    `
      <p style="margin:0 0 6px;font-size:14px;color:#111827;font-weight:600;">Hi ${escapeHtml(clientName)},</p>
      <p style="margin:0 0 18px;font-size:13px;color:#4b5563;line-height:1.5;">
        Please find invoice <strong>${escapeHtml(number)}</strong>${dueDate ? ` due on <strong>${escapeHtml(dueDate)}</strong>` : ""}.
        Balance due: <strong style="color:#007fd4;">${escapeHtml(formatCurrency(remaining))}</strong>.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        <thead>
          <tr style="background:#f9fafb;">
            <th style="padding:8px;text-align:left;font-size:11px;text-transform:uppercase;color:#6b7280;border-bottom:2px solid #e5e7eb;">Item</th>
            <th style="padding:8px;text-align:center;font-size:11px;text-transform:uppercase;color:#6b7280;border-bottom:2px solid #e5e7eb;">Qty</th>
            <th style="padding:8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280;border-bottom:2px solid #e5e7eb;">Rate</th>
            <th style="padding:8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280;border-bottom:2px solid #e5e7eb;">Amount</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="text-align:right;font-size:13px;color:#374151;line-height:1.8;">
        <div>Subtotal: <strong>${escapeHtml(formatCurrency(subtotal))}</strong></div>
        ${discount > 0 ? `<div>Discount: <strong>-${escapeHtml(formatCurrency(discount))}</strong></div>` : ""}
        ${taxPercent > 0 ? `<div>GST / Tax (${taxPercent}%): <strong>${escapeHtml(formatCurrency(taxAmount))}</strong></div>` : ""}
        <div>Total: <strong>${escapeHtml(formatCurrency(total))}</strong></div>
        ${advancePaid > 0 ? `<div>Paid / Advance: <strong>-${escapeHtml(formatCurrency(advancePaid))}</strong></div>` : ""}
        <div style="font-size:16px;color:#007fd4;font-weight:700;margin-top:6px;">Balance Due: ${escapeHtml(formatCurrency(remaining))}</div>
      </div>
      ${paymentBlock}
      ${
        notes
          ? `<div style="margin-top:14px;padding:12px 14px;background:#f9fafb;border-radius:8px;font-size:12px;color:#4b5563;line-height:1.5;"><strong>Notes:</strong><br/>${escapeHtml(notes).replace(/\n/g, "<br/>")}</div>`
          : ""
      }
    `,
    `Invoice ${number} · OneFrame Studios`
  );

  const text = [
    `Hi ${clientName},`,
    ``,
    `Invoice ${number}`,
    dueDate ? `Due date: ${dueDate}` : "",
    ``,
    ...items.map((i) => `- ${i.description} (${i.qty} x ${formatCurrency(i.rate)}) = ${formatCurrency(i.qty * i.rate)}`),
    ``,
    `Total: ${formatCurrency(total)}`,
    advancePaid > 0 ? `Paid / Advance: ${formatCurrency(advancePaid)}` : "",
    `Balance Due: ${formatCurrency(remaining)}`,
    paymentDetails ? `\nPayment Details: ${paymentDetails}` : "",
    safePaymentLink ? `Pay online: ${safePaymentLink}` : "",
    notes ? `\nNotes: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const result = await sendStudioEmail({
    to: toEmail,
    subject: `Invoice ${number} (${formatCurrency(remaining)} due) | OneFrame Studios`,
    text,
    html,
    category: "invoice",
  });

  return NextResponse.json({ ok: true, ...result });
}
