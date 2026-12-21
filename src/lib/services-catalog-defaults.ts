import type { PackageRecord, ServiceRecord } from "@/lib/admin/types";

export type PublicServiceCategory =
  | "Video Editing"
  | "Short-Form"
  | "Finishing & VFX"
  | "Design & Branding";

export const PUBLIC_SERVICE_CATEGORIES: PublicServiceCategory[] = [
  "Video Editing",
  "Short-Form",
  "Finishing & VFX",
  "Design & Branding",
];

export const DEFAULT_SERVICES: ServiceRecord[] = [
  {
    id: "youtube-gaming",
    name: "YouTube & Gaming Edits",
    category: "Video Editing",
    contactService: "gaming",
    description:
      "Tight storytelling built around audience retention. Raw stream recordings and long-form footage shaped with clean pacing, memes, SFX, and balanced dialogue.",
    priceMin: 550,
    priceMax: 850,
    pricingType: "Fixed",
    unitLabel: "per 5 min",
    deliveryTime: "48–72 hours",
    revisions: 2,
    addOns: [
      "Story arc & retention pacing",
      "Dynamic zooms, cuts & clean transitions",
      "Sound effects & -14 LUFS audio mix",
      "1080p or 4K H.265 YouTube master",
    ],
    featured: true,
    enabled: true,
    displayOrder: 1,
  },
  {
    id: "cinematic-editing",
    name: "Cinematic & Brand Editing",
    category: "Video Editing",
    contactService: "cinematic",
    description:
      "Narrative-driven edits for brand launches, commercials, documentaries, and hero montages with deliberate rhythm, licensed score, and polished sound design.",
    priceMin: 2500,
    priceMax: 2500,
    pricingType: "Per Minute",
    unitLabel: "per min",
    deliveryTime: "4–7 business days",
    revisions: 2,
    addOns: [
      "Custom narrative assembly & beat sync",
      "Layered cinematic SFX & risers",
      "Base color match & filmic grade",
      "4K master + social cutdown ready",
    ],
    featured: false,
    enabled: true,
    displayOrder: 2,
  },
  {
    id: "shorts-reels",
    name: "Shorts, Reels & TikToks",
    category: "Short-Form",
    contactService: "shorts",
    description:
      "Scroll-stopping vertical clips engineered for the first three seconds. Clean animated captions, punchy pacing, and platform-safe framing for daily posting.",
    priceMin: 250,
    priceMax: 300,
    pricingType: "Fixed",
    unitLabel: "per clip",
    deliveryTime: "Under 24 hours",
    revisions: 2,
    addOns: [
      "9:16 framing & hook restructuring",
      "Custom styled kinetic subtitles",
      "Trending SFX & music sync",
      "Watermark-free 1080×1920 60fps MP4",
    ],
    featured: true,
    enabled: true,
    displayOrder: 3,
  },
  {
    id: "stream-highlights",
    name: "Stream Highlights & Clips",
    category: "Short-Form",
    contactService: "highlights",
    description:
      "Turn multi-hour Twitch or YouTube streams into sharp highlight reels or batches of viral clip candidates without sorting footage yourself.",
    priceMin: 450,
    priceMax: 900,
    pricingType: "Fixed",
    unitLabel: "per cut",
    deliveryTime: "24–48 hours",
    revisions: 2,
    addOns: [
      "Best-moment selection from full VODs",
      "Facecam framing & HUD clarity",
      "Subtitles, callouts & clean SFX",
      "Ready for YouTube or vertical feeds",
    ],
    featured: false,
    enabled: true,
    displayOrder: 4,
  },
  {
    id: "color-grading",
    name: "Color Grading & Look Dev",
    category: "Finishing & VFX",
    contactService: "color-vfx",
    description:
      "Consistent exposure, natural skin tones, and cohesive mood across every camera angle using calibrated DaVinci Resolve node pipelines.",
    priceMin: 1200,
    priceMax: 1200,
    pricingType: "Custom",
    unitLabel: "per project",
    deliveryTime: "24–48 hours",
    revisions: 2,
    addOns: [
      "LOG / RAW conversion & shot matching",
      "Custom look development & LUTs",
      "Skin-tone balancing & noise reduction",
      "Rec.709 web or ProRes 422 master",
    ],
    featured: false,
    enabled: true,
    displayOrder: 5,
  },
  {
    id: "vfx-motion",
    name: "VFX, Compositing & Motion",
    category: "Finishing & VFX",
    contactService: "motion",
    description:
      "Clean 2D/3D camera tracking, green-screen keying, rotoscoping, title sequences, and custom lower-thirds built directly inside your final cut.",
    priceMin: 1500,
    priceMax: 1500,
    pricingType: "Custom",
    unitLabel: "per scope",
    deliveryTime: "2–4 days",
    revisions: 2,
    addOns: [
      "Rotoscoping & object cleanup",
      "2D/3D planar tracking & HUD callouts",
      "Kinetic titles & animated lower-thirds",
      "Alpha-channel asset delivery on request",
    ],
    featured: false,
    enabled: true,
    displayOrder: 6,
  },
  {
    id: "youtube-thumbnails",
    name: "YouTube Thumbnails",
    category: "Design & Branding",
    contactService: "branding",
    description:
      "High-contrast, readable thumbnails composed specifically for mobile feeds and clear visual storytelling that earns the click without clutter.",
    priceMin: 200,
    priceMax: 250,
    pricingType: "Fixed",
    unitLabel: "per thumbnail",
    deliveryTime: "Under 24 hours",
    revisions: 2,
    addOns: [
      "1280×720 high-res PNG/JPG export",
      "Clean lighting, cutouts & depth",
      "Readable mobile-tested typography",
      "A/B variant option available",
    ],
    featured: false,
    enabled: true,
    displayOrder: 7,
  },
  {
    id: "graphic-logo",
    name: "Graphic & Logo Design",
    category: "Design & Branding",
    contactService: "branding",
    description:
      "Distinctive creator emblems, campaign visuals, and social graphics designed to stay crisp from profile avatars to full-resolution banners.",
    priceMin: 400,
    priceMax: 600,
    pricingType: "Fixed",
    unitLabel: "per asset",
    deliveryTime: "24–48 hours",
    revisions: 2,
    addOns: [
      "Logos: ₹500–₹600 · Graphics: ₹400–₹550",
      "High-resolution PNG & transparent exports",
      "Matched color palette & typography",
      "Consistent across YouTube, X & Discord",
    ],
    featured: false,
    enabled: true,
    displayOrder: 8,
  },
  {
    id: "banners-streamer",
    name: "Banners & Streamer Packs",
    category: "Design & Branding",
    contactService: "streamer-pack",
    description:
      "Complete channel visual identity—YouTube banners (₹1,000–₹1,500) or full OBS streamer packs with overlays, alerts, screens, and panels.",
    priceMin: 2500,
    priceMax: 4000,
    pricingType: "Fixed",
    unitLabel: "full pack",
    deliveryTime: "3–5 days",
    revisions: 2,
    addOns: [
      "Channel banners & safe-zone crops",
      "Starting Soon, BRB & Offline screens",
      "Stream overlays, facecam & panels",
      "Organized OBS-ready folder delivery",
    ],
    featured: true,
    enabled: true,
    displayOrder: 9,
  },
];

export const DEFAULT_PACKAGES: PackageRecord[] = [
  {
    id: "pkg-starter",
    name: "Starter",
    serviceGroup: "Shorts Packages",
    quantity: 10,
    unitPrice: 260,
    totalPrice: 2600,
    discountPercent: 13,
    cadence: "Flexible monthly delivery",
    includedServices: ["10 vertical Shorts/Reels", "Animated subtitles & SFX", "2 revisions per clip"],
    bonusFeatures: [],
    expiresAt: "2027-03-31",
    featured: false,
    active: true,
  },
  {
    id: "pkg-creator",
    name: "Creator",
    serviceGroup: "Shorts Packages",
    quantity: 15,
    unitPrice: 240,
    totalPrice: 3600,
    discountPercent: 20,
    cadence: "Ideal for 3–4 posts / week",
    includedServices: ["15 vertical Shorts/Reels", "Custom caption template", "2 revisions per clip"],
    bonusFeatures: [],
    expiresAt: "2027-03-31",
    featured: false,
    active: true,
  },
  {
    id: "pkg-growth",
    name: "Growth",
    serviceGroup: "Shorts Packages",
    quantity: 20,
    unitPrice: 225,
    totalPrice: 4500,
    discountPercent: 25,
    cadence: "Daily reach with queue priority",
    includedServices: ["20 vertical Shorts/Reels", "Priority 24h queue", "2 revisions per clip"],
    bonusFeatures: ["Queue priority"],
    expiresAt: "2027-03-31",
    featured: true,
    active: true,
  },
  {
    id: "pkg-pro",
    name: "Pro",
    serviceGroup: "Shorts Packages",
    quantity: 30,
    unitPrice: 220,
    totalPrice: 6600,
    discountPercent: 27,
    cadence: "Dedicated editor & daily drops",
    includedServices: ["30 vertical Shorts/Reels", "Dedicated lead editor", "2 revisions per clip"],
    bonusFeatures: ["Dedicated editor"],
    expiresAt: "2027-03-31",
    featured: false,
    active: true,
  },
];

export function normalizePublicCategory(category: ServiceRecord["category"]): PublicServiceCategory {
  if (category === "Video Editing") return "Video Editing";
  if (category === "Short-Form" || category === "Bundles") return "Short-Form";
  if (category === "Finishing & VFX") return "Finishing & VFX";
  return "Design & Branding";
}

export function formatServicePriceRange(service: Pick<ServiceRecord, "priceMin" | "priceMax" | "pricingType">): string {
  const min = Math.max(0, Math.round(Number(service.priceMin) || 0));
  const max = Math.max(min, Math.round(Number(service.priceMax) || min));
  if (service.pricingType === "Custom" && min === max) {
    return `From ₹${min.toLocaleString("en-IN")}`;
  }
  if (min === max) {
    return `₹${min.toLocaleString("en-IN")}`;
  }
  return `₹${min.toLocaleString("en-IN")} – ₹${max.toLocaleString("en-IN")}`;
}

export function resolveContactServiceSlug(service: Pick<ServiceRecord, "contactService" | "category" | "name">): string {
  if (service.contactService && service.contactService.trim()) {
    return service.contactService.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  }
  const normalized = normalizePublicCategory(service.category);
  if (normalized === "Short-Form") return "shorts";
  if (normalized === "Finishing & VFX") return "color-vfx";
  if (normalized === "Design & Branding") return "branding";
  return service.name.toLowerCase().includes("cinematic") ? "cinematic" : "gaming";
}

export interface ServicesCatalogData {
  services: ServiceRecord[];
  packages: PackageRecord[];
}

const VALID_CATEGORIES = new Set<ServiceRecord["category"]>([
  "Video Editing",
  "Short-Form",
  "Finishing & VFX",
  "Design & Branding",
  "Design",
  "Bundles",
  "Branding",
]);

const VALID_PRICING_TYPES = new Set<ServiceRecord["pricingType"]>([
  "Fixed",
  "Hourly",
  "Per Minute",
  "Custom",
]);

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanNumber(value: unknown, fallback = 0, min = 0, max = 10_000_000): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function cleanStringArray(value: unknown, maxItems = 20, maxLen = 180): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function sanitizeServicesList(raw: unknown): ServiceRecord[] | null {
  if (!Array.isArray(raw)) return null;
  const result: ServiceRecord[] = [];
  for (let i = 0; i < Math.min(raw.length, 60); i++) {
    const row = raw[i];
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const item = row as Record<string, unknown>;
    const name = cleanText(item.name, 120);
    if (!name) continue;
    const rawCategory = cleanText(item.category, 40) as ServiceRecord["category"];
    const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "Video Editing";
    const rawPricing = cleanText(item.pricingType, 30) as ServiceRecord["pricingType"];
    const pricingType = VALID_PRICING_TYPES.has(rawPricing) ? rawPricing : "Fixed";
    const priceMin = cleanNumber(item.priceMin, 0);
    const priceMax = Math.max(priceMin, cleanNumber(item.priceMax, priceMin));
    const id =
      cleanText(item.id, 80).replace(/[^a-zA-Z0-9_-]/g, "") || `svc-${Date.now()}-${i}`;
    result.push({
      id,
      name,
      category,
      contactService: cleanText(item.contactService, 60)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "") || undefined,
      description: cleanText(item.description, 600),
      priceMin,
      priceMax,
      pricingType,
      unitLabel: cleanText(item.unitLabel, 60) || "per project",
      deliveryTime: cleanText(item.deliveryTime, 60) || "48–72 hours",
      revisions: cleanNumber(item.revisions, 2, 0, 50),
      addOns: cleanStringArray(item.addOns, 16, 180),
      featured: Boolean(item.featured),
      enabled: item.enabled === undefined ? true : Boolean(item.enabled),
      displayOrder: cleanNumber(item.displayOrder, i + 1, 0, 999),
    });
  }
  return result.sort((a, b) => a.displayOrder - b.displayOrder);
}

export function sanitizePackagesList(raw: unknown): PackageRecord[] | null {
  if (!Array.isArray(raw)) return null;
  const result: PackageRecord[] = [];
  for (let i = 0; i < Math.min(raw.length, 40); i++) {
    const row = raw[i];
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const item = row as Record<string, unknown>;
    const name = cleanText(item.name, 100);
    if (!name) continue;
    const quantity = cleanNumber(item.quantity, 1, 1, 1000);
    const unitPrice = cleanNumber(item.unitPrice, 0);
    const totalPrice = cleanNumber(item.totalPrice, quantity * unitPrice);
    const id =
      cleanText(item.id, 80).replace(/[^a-zA-Z0-9_-]/g, "") || `pkg-${Date.now()}-${i}`;
    result.push({
      id,
      name,
      serviceGroup: cleanText(item.serviceGroup, 80) || "Shorts Packages",
      quantity,
      unitPrice,
      totalPrice,
      discountPercent: cleanNumber(item.discountPercent, 0, 0, 99),
      cadence: cleanText(item.cadence, 160) || undefined,
      includedServices: cleanStringArray(item.includedServices, 12, 160),
      bonusFeatures: cleanStringArray(item.bonusFeatures, 10, 160),
      expiresAt: cleanText(item.expiresAt, 20),
      featured: Boolean(item.featured),
      active: item.active === undefined ? true : Boolean(item.active),
    });
  }
  return result;
}
