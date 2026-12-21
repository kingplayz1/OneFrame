import prisma from "@/database/prisma";
import { initialAdminState } from "./seed-data";
import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  sanitizePackagesList,
  sanitizeServicesList,
} from "@/lib/services-catalog-defaults";
import { SERVICES_CONTENT_BLOCK_KEY } from "@/lib/public-services-catalog";
import {
  ActivityLogRecord,
  AdminState,
  AssetCategory,
  ClientRecord,
  ContactSubmissionRecord,
  ExpenseRecord,
  InvoiceRecord,
  InvoiceStatus,
  Lead,
  LeadStatus,
  MediaAssetRecord,
  PaymentMethod,
  PaymentRecord,
  PortfolioRecord,
  ProjectRecord,
  ProjectStatus,
  QuotationItem,
  RedirectEntryRecord,
  TeamMemberRecord,
} from "./types";

function toIsoDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function toTimestamp(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`;
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "CL"
  );
}

function mapClientStatus(status: string): ClientRecord["status"] {
  const s = status.toUpperCase();
  if (s === "ACTIVE") return "Active";
  if (s === "VIP") return "VIP";
  if (s === "LEAD" || s === "QUALIFIED") return "Lead";
  return "Inactive";
}

function mapProjectStage(stage: string, status: string): ProjectStatus {
  const st = status.toUpperCase();
  const sg = stage.toUpperCase();
  if (st === "CANCELLED") return "Cancelled";
  if (sg === "ARCHIVED" || st === "PUBLISHED") return "Completed";
  if (sg === "DELIVERY") return "Delivered";
  if (sg === "POST_PROD") return "Editing";
  if (sg === "PRODUCTION") return "Assigned to Editor";
  if (sg === "PRE_PROD") return "Brief Received";
  if (sg === "QUOTING") return "Waiting for Advance";
  return "New Project";
}

function mapInvoiceStatus(status: string): InvoiceStatus {
  switch (status.toUpperCase()) {
    case "PAID":
      return "Paid";
    case "SENT":
    case "VIEWED":
      return "Sent";
    case "OVERDUE":
      return "Overdue";
    case "CANCELLED":
      return "Cancelled";
    case "PARTIAL":
      return "Partial";
    default:
      return "Draft";
  }
}

function mapPaymentMethod(method: string): PaymentMethod {
  switch (method.toUpperCase()) {
    case "UPI":
      return "UPI";
    case "BANK_TRANSFER":
      return "Bank Transfer";
    case "RAZORPAY":
      return "Razorpay";
    case "STRIPE":
      return "Stripe";
    case "CASH":
      return "Cash";
    default:
      return "Other";
  }
}

function mapExpenseCategory(category: string): ExpenseRecord["category"] {
  switch (category.toUpperCase()) {
    case "CONTRACTOR":
      return "Editor Payout";
    case "SOFTWARE":
      return "Software";
    case "HARDWARE":
      return "Hardware";
    case "MARKETING":
      return "Marketing";
    case "STORAGE":
      return "Storage";
    default:
      return "Other";
  }
}

function mapAssetCategory(type: string): AssetCategory {
  switch (type.toUpperCase()) {
    case "RAW":
      return "Client Footage";
    case "EDIT":
      return "Edited Videos";
    case "DELIVERABLE":
    case "EXPORT":
      return "Final Deliveries";
    case "CONTRACT":
      return "Contracts & Documents";
    default:
      return "Raw Project Files";
  }
}

function mapContactStatus(status: string): ContactSubmissionRecord["status"] {
  switch (status.toUpperCase()) {
    case "READ":
      return "Read";
    case "REPLIED":
      return "Replied";
    case "CONVERTED":
      return "Converted";
    default:
      return "Unread";
  }
}

function mapContactToLeadStatus(status: string): LeadStatus {
  switch (status.toUpperCase()) {
    case "READ":
    case "REPLIED":
      return "Contacted";
    case "CONVERTED":
      return "Won";
    default:
      return "New";
  }
}

function parseContactLeadMeta(details: string): { service: string; budget: number; notes: string } {
  const firstLine = details.split("\n")[0] ?? "";
  let service = "Video Editing";
  if (firstLine.includes("Service:")) {
    const match = firstLine.match(/Service:\s*([^|\n]+)/i);
    if (match?.[1]) service = match[1].trim();
  }
  const rest = firstLine.includes("Service:")
    ? details.split("\n").slice(1).join("\n").trim()
    : details.trim();
  return {
    service,
    budget: 0,
    notes: rest || details.trim(),
  };
}

function parseInvoiceItems(raw: unknown): QuotationItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      description: String(row.description ?? "Item"),
      qty: Number(row.quantity ?? row.qty ?? 1) || 1,
      rate: Number(row.unitPrice ?? row.rate ?? 0) || 0,
    };
  });
}

function parseMilestones(raw: unknown): ProjectRecord["milestones"] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const status = String(row.status ?? "").toUpperCase();
    return {
      id: String(row.id ?? `ms-${idx}`),
      label: String(row.name ?? row.label ?? `Milestone ${idx + 1}`),
      date: typeof row.date === "string" ? row.date.slice(0, 10) : "",
      done: Boolean(row.done ?? (status === "DONE" || status === "COMPLETED")),
    };
  });
}

export async function loadRealAdminData(): Promise<Partial<AdminState>> {
  const result: Partial<AdminState> = {
    integrations: initialAdminState.integrations.map((item) => ({
      ...item,
      configured: Boolean(process.env[item.envKey] && String(process.env[item.envKey]).trim().length > 0),
    })),
  };

  try {
    const [
      editors,
      dbClients,
      dbProjects,
      dbInvoices,
      dbPayments,
      dbExpenses,
      dbContacts,
      dbAssets,
      dbRedirects,
      dbSiteConfig,
      dbPageContent,
      dbServicesCatalog,
      dbTimeline,
    ] = await Promise.all([
      prisma.editor.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
      prisma.client.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
      prisma.project
        .findMany({ include: { editor: true, client: true }, orderBy: { createdAt: "desc" } })
        .catch(() => []),
      prisma.invoice.findMany({ orderBy: { issueDate: "desc" } }).catch(() => []),
      prisma.payment.findMany({ orderBy: { date: "desc" } }).catch(() => []),
      prisma.expense.findMany({ orderBy: { date: "desc" } }).catch(() => []),
      prisma.contactSubmission.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
      prisma.mediaAsset
        .findMany({ include: { editor: true }, orderBy: { createdAt: "desc" } })
        .catch(() => []),
      prisma.urlRedirect.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
      prisma.siteConfig.findUnique({ where: { key: "contact" } }).catch(() => null),
      prisma.contentBlock.findUnique({ where: { key: "site.pages_content" } }).catch(() => null),
      prisma.contentBlock.findUnique({ where: { key: SERVICES_CONTENT_BLOCK_KEY } }).catch(() => null),
      prisma.timelineEvent.findMany({ orderBy: { createdAt: "desc" }, take: 30 }).catch(() => []),
    ]);

    const clients: ClientRecord[] = dbClients.map((c, idx) => ({
      id: c.id,
      code: `CL-${String(idx + 1).padStart(3, "0")}`,
      name: c.name,
      company: c.company ?? "",
      email: c.email,
      phone: c.phone ?? "",
      instagram: "",
      youtube: c.website ?? "",
      category: "Creator",
      status: mapClientStatus(c.status),
      joinedAt: toIsoDate(c.createdAt),
      notes: c.notes ?? "",
      avatarInitials: getInitials(c.name),
      conversations: [],
    }));

    const team: TeamMemberRecord[] = editors.map((e) => {
      const capacity = typeof e.capacityPercent === "number" ? e.capacityPercent : 0;
      const availability: TeamMemberRecord["availability"] =
        capacity >= 90 ? "Overbooked" : capacity >= 65 ? "Busy" : "Available";
      return {
        id: e.id,
        name: e.name,
        email: "",
        role: e.role || "Video Editor",
        specialty: e.specialties.join(", "),
        availability,
        capacityPercent: capacity,
        hourlyRate: e.hourlyRate ?? 0,
        completedProjects: e.projectCount ?? 0,
        onTimeRate: 100,
        tools: e.software ?? [],
        location: e.location ?? "",
        joinedAt: toIsoDate(e.createdAt),
      };
    });

    const projects: ProjectRecord[] = dbProjects.map((p, idx) => {
      const mappedStatus = mapProjectStage(p.stage, p.status);
      const isDone = mappedStatus === "Completed" || mappedStatus === "Delivered";
      return {
        id: p.id,
        code: `OF-${new Date(p.createdAt).getUTCFullYear()}-${String(idx + 1).padStart(3, "0")}`,
        name: p.title,
        clientId: p.clientId ?? "",
        service: p.category || "Video Editing",
        editorId: p.editorId ?? "",
        status: mappedStatus,
        startDate: toIsoDate(p.createdAt),
        deadline: toIsoDate(p.expectedCloseDate),
        totalPrice: p.budget ?? 0,
        advance: p.spent ?? 0,
        priority: "Medium",
        progress: isDone ? 100 : mappedStatus === "Editing" ? 50 : 0,
        revisionCount: 0,
        maxRevisions: 2,
        sourceUrl: "",
        outputUrl: p.videoUrl ?? "",
        notes: p.description ?? "",
        clientApproved: isDone,
        milestones: parseMilestones(p.timeline),
      };
    });

    const portfolio: PortfolioRecord[] = dbProjects
      .filter((p) => p.status.toUpperCase() === "PUBLISHED")
      .map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        clientName: p.client?.name ?? "",
        editorName: p.editor?.name ?? "",
        description: p.description ?? "",
        thumbnailUrl: p.thumbnailUrl ?? "",
        videoUrl: p.videoUrl ?? "",
        beforeAfterNote: "",
        tools: p.tags ?? [],
        featured: false,
        published: true,
        publishedAt: toIsoDate(p.createdAt),
      }));

    const invoices: InvoiceRecord[] = dbInvoices.map((inv) => {
      const paidAmount = dbPayments
        .filter((pay) => pay.invoiceId === inv.id)
        .reduce((sum, pay) => sum + pay.amount, 0);
      const taxPercent = inv.subtotal > 0 ? Math.round((inv.tax / inv.subtotal) * 100) : 0;
      return {
        id: inv.id,
        number: inv.number,
        clientId: inv.clientId,
        projectId: inv.projectId ?? "",
        items: parseInvoiceItems(inv.items),
        discount: 0,
        taxPercent,
        advancePaid: paidAmount,
        status: mapInvoiceStatus(inv.status),
        paymentMethod: "Bank Transfer",
        issueDate: toIsoDate(inv.issueDate),
        dueDate: toIsoDate(inv.dueDate),
        paidDate: toIsoDate(inv.paidDate),
        notes: inv.notes ?? "",
      };
    });

    const payments: PaymentRecord[] = dbPayments.map((pay) => ({
      id: pay.id,
      invoiceId: pay.invoiceId ?? "",
      clientId: pay.clientId,
      amount: pay.amount,
      method: mapPaymentMethod(pay.method),
      reference: pay.reference ?? "",
      date: toIsoDate(pay.date),
      type: "Full",
      notes: pay.notes ?? "",
    }));

    const expenses: ExpenseRecord[] = dbExpenses.map((exp) => ({
      id: exp.id,
      category: mapExpenseCategory(exp.category),
      vendor: exp.vendor ?? "",
      description: exp.notes ?? "",
      amount: exp.amount,
      date: toIsoDate(exp.date),
      editorId: exp.editorId ?? "",
    }));

    const contacts: ContactSubmissionRecord[] = dbContacts.map((c) => {
      const parsed = parseContactLeadMeta(c.details);
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        service: parsed.service,
        budget: "",
        message: c.details,
        status: mapContactStatus(c.status),
        submittedAt: toIsoDate(c.createdAt),
      };
    });

    const leads: Lead[] = dbContacts.map((c) => {
      const parsed = parseContactLeadMeta(c.details);
      return {
        id: c.id,
        name: c.name,
        instagram: "",
        email: c.email,
        whatsapp: "",
        youtube: "",
        category: "Creator",
        service: parsed.service,
        budget: parsed.budget,
        source: "Website",
        notes: parsed.notes,
        followUpDate: toIsoDate(c.createdAt),
        status: mapContactToLeadStatus(c.status),
        createdAt: toIsoDate(c.createdAt),
      };
    });

    const assets: MediaAssetRecord[] = dbAssets.map((a) => ({
      id: a.id,
      name: a.originalName || a.filename,
      category: mapAssetCategory(a.type),
      projectId: a.projectId ?? "",
      sizeMB: Math.round((a.size / (1024 * 1024)) * 100) / 100,
      format: a.mimeType,
      version: 1,
      url: a.url,
      uploadedBy: a.editor?.name ?? "",
      uploadedAt: toIsoDate(a.createdAt),
      access: "Internal",
    }));

    const redirects: RedirectEntryRecord[] = dbRedirects.map((r) => ({
      id: r.id,
      fromPath: r.oldSlug,
      toPath: r.newSlug,
      type: r.redirectType === 302 ? 302 : 301,
      active: r.status === "active",
    }));

    const activity: ActivityLogRecord[] = dbTimeline.map((t) => ({
      id: t.id,
      actor: "Studio",
      action: t.title,
      entity: t.description,
      timestamp: toTimestamp(t.createdAt),
      category: "Project",
    }));

    result.clients = clients;
    result.team = team;
    result.projects = projects;
    result.portfolio = portfolio;
    result.invoices = invoices;
    result.payments = payments;
    result.expenses = expenses;
    result.contacts = contacts;
    result.leads = leads;
    result.assets = assets;
    result.redirects = redirects;
    result.activity = activity;
    result.activePortalClientId = clients[0]?.id ?? "";

    const rawCatalog =
      dbServicesCatalog?.content &&
      typeof dbServicesCatalog.content === "object" &&
      !Array.isArray(dbServicesCatalog.content)
        ? (dbServicesCatalog.content as Record<string, unknown>)
        : null;
    const dbServices = rawCatalog ? sanitizeServicesList(rawCatalog.services) : null;
    const dbPackages = rawCatalog ? sanitizePackagesList(rawCatalog.packages) : null;
    result.services = dbServices !== null ? dbServices : DEFAULT_SERVICES;
    result.packages = dbPackages !== null ? dbPackages : DEFAULT_PACKAGES;

    const extraContent =
      dbPageContent?.content && typeof dbPageContent.content === "object" && !Array.isArray(dbPageContent.content)
        ? (dbPageContent.content as Record<string, unknown>)
        : {};

    if (dbSiteConfig || dbPageContent) {
      result.website = {
        ...initialAdminState.website,
        contactEmail: dbSiteConfig?.contactEmail ?? "",
        contactPhone: dbSiteConfig?.phone ?? "",
        contactAddress: dbSiteConfig?.address ?? "",
        socialInstagram: dbSiteConfig?.instagramUrl ?? "",
        socialYoutube: dbSiteConfig?.youtubeUrl ?? "",
        socialDiscord: dbSiteConfig?.discordUrl ?? "",
        socialTwitter: typeof extraContent.socialTwitter === "string" ? extraContent.socialTwitter : "",
        footerTagline:
          typeof extraContent.footerTagline === "string" && extraContent.footerTagline.trim()
            ? extraContent.footerTagline
            : initialAdminState.website.footerTagline,
        aboutHeading:
          typeof extraContent.aboutHeading === "string" && extraContent.aboutHeading.trim()
            ? extraContent.aboutHeading
            : initialAdminState.website.aboutHeading,
        aboutBody:
          typeof extraContent.aboutBody === "string" && extraContent.aboutBody.trim()
            ? extraContent.aboutBody
            : initialAdminState.website.aboutBody,
      };
      if (dbSiteConfig) {
        result.settings = {
          ...initialAdminState.settings,
          ownerEmail: dbSiteConfig.contactEmail ?? "",
          allowedAdminIds: dbSiteConfig.adminDiscordIds ?? "",
        };
      }
    }
  } catch {
    result.services = DEFAULT_SERVICES;
    result.packages = DEFAULT_PACKAGES;
  }

  return result;
}
