"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ArrowUpRight } from "lucide-react";

type ServiceCategory =
  | "All"
  | "Video Editing"
  | "Short-Form"
  | "Finishing & VFX"
  | "Design & Branding";

interface ServiceItem {
  id: string;
  contactService: string;
  category: Exclude<ServiceCategory, "All">;
  title: string;
  summary: string;
  price: string;
  unit: string;
  turnaround: string;
  revisions: string;
  deliverables: string[];
}

const CATEGORIES: ServiceCategory[] = [
  "All",
  "Video Editing",
  "Short-Form",
  "Finishing & VFX",
  "Design & Branding",
];

const PILLARS = [
  {
    index: "01",
    title: "Long-Form & Gaming",
    caption: "Retention-paced cuts, audio mix & sound design",
    price: "From ₹550 / 5 min",
    image: "/images/services-editing-suite.jpg",
    alt: "OneFrame Studios dual-monitor video editing workstation",
    filter: "Video Editing" as ServiceCategory,
  },
  {
    index: "02",
    title: "Short-Form & Motion",
    caption: "Vertical hooks, kinetic captions & Reels pacing",
    price: "From ₹250 / clip",
    image: "/images/services-shortform-motion.jpg",
    alt: "Vertical short-form editing and motion design studio desk",
    filter: "Short-Form" as ServiceCategory,
  },
  {
    index: "03",
    title: "Color & Finishing",
    caption: "Custom LUTs, HDR mastering & clean compositing",
    price: "From ₹1,200 / project",
    image: "/images/services-color-grading.jpg",
    alt: "Color grading control console inside darkened mastering suite",
    filter: "Finishing & VFX" as ServiceCategory,
  },
];

const SERVICES: ServiceItem[] = [
  {
    id: "youtube-gaming",
    contactService: "gaming",
    category: "Video Editing",
    title: "YouTube & Gaming Edits",
    summary:
      "Tight storytelling built around audience retention. Raw stream recordings and long-form footage shaped with clean pacing, memes, SFX, and balanced dialogue.",
    price: "₹550 – ₹850",
    unit: "per 5 min",
    turnaround: "48–72 hours",
    revisions: "2 revisions",
    deliverables: [
      "Story arc & retention pacing",
      "Dynamic zooms, cuts & clean transitions",
      "Sound effects & -14 LUFS audio mix",
      "1080p or 4K H.265 YouTube master",
    ],
  },
  {
    id: "cinematic-editing",
    contactService: "cinematic",
    category: "Video Editing",
    title: "Cinematic & Brand Editing",
    summary:
      "Narrative-driven edits for brand launches, commercials, documentaries, and hero montages with deliberate rhythm, licensed score, and polished sound design.",
    price: "₹2,500",
    unit: "per min",
    turnaround: "4–7 business days",
    revisions: "2 revisions",
    deliverables: [
      "Custom narrative assembly & beat sync",
      "Layered cinematic SFX & risers",
      "Base color match & filmic grade",
      "4K master + social cutdown ready",
    ],
  },
  {
    id: "shorts-reels",
    contactService: "shorts",
    category: "Short-Form",
    title: "Shorts, Reels & TikToks",
    summary:
      "Scroll-stopping vertical clips engineered for the first three seconds. Clean animated captions, punchy pacing, and platform-safe framing for daily posting.",
    price: "₹250 – ₹300",
    unit: "per clip",
    turnaround: "Under 24 hours",
    revisions: "2 revisions",
    deliverables: [
      "9:16 framing & hook restructuring",
      "Custom styled kinetic subtitles",
      "Trending SFX & music sync",
      "Watermark-free 1080×1920 60fps MP4",
    ],
  },
  {
    id: "stream-highlights",
    contactService: "highlights",
    category: "Short-Form",
    title: "Stream Highlights & Clips",
    summary:
      "Turn multi-hour Twitch or YouTube streams into sharp highlight reels or batches of viral clip candidates without sorting footage yourself.",
    price: "₹450 – ₹900",
    unit: "per cut",
    turnaround: "24–48 hours",
    revisions: "2 revisions",
    deliverables: [
      "Best-moment selection from full VODs",
      "Facecam framing & HUD clarity",
      "Subtitles, callouts & clean SFX",
      "Ready for YouTube or vertical feeds",
    ],
  },
  {
    id: "color-grading",
    contactService: "color-vfx",
    category: "Finishing & VFX",
    title: "Color Grading & Look Dev",
    summary:
      "Consistent exposure, natural skin tones, and cohesive mood across every camera angle using calibrated DaVinci Resolve node pipelines.",
    price: "From ₹1,200",
    unit: "per project",
    turnaround: "24–48 hours",
    revisions: "2 revisions",
    deliverables: [
      "LOG / RAW conversion & shot matching",
      "Custom look development & LUTs",
      "Skin-tone balancing & noise reduction",
      "Rec.709 web or ProRes 422 master",
    ],
  },
  {
    id: "vfx-motion",
    contactService: "motion",
    category: "Finishing & VFX",
    title: "VFX, Compositing & Motion",
    summary:
      "Clean 2D/3D camera tracking, green-screen keying, rotoscoping, title sequences, and custom lower-thirds built directly inside your final cut.",
    price: "From ₹1,500",
    unit: "per scope",
    turnaround: "2–4 days",
    revisions: "2 revisions",
    deliverables: [
      "Rotoscoping & object cleanup",
      "2D/3D planar tracking & HUD callouts",
      "Kinetic titles & animated lower-thirds",
      "Alpha-channel asset delivery on request",
    ],
  },
  {
    id: "youtube-thumbnails",
    contactService: "branding",
    category: "Design & Branding",
    title: "YouTube Thumbnails",
    summary:
      "High-contrast, readable thumbnails composed specifically for mobile feeds and clear visual storytelling that earns the click without clutter.",
    price: "₹200 – ₹250",
    unit: "per thumbnail",
    turnaround: "Under 24 hours",
    revisions: "2 revisions",
    deliverables: [
      "1280×720 high-res PNG/JPG export",
      "Clean lighting, cutouts & depth",
      "Readable mobile-tested typography",
      "A/B variant option available",
    ],
  },
  {
    id: "graphic-logo",
    contactService: "branding",
    category: "Design & Branding",
    title: "Graphic & Logo Design",
    summary:
      "Distinctive creator emblems, campaign visuals, and social graphics designed to stay crisp from profile avatars to full-resolution banners.",
    price: "₹400 – ₹600",
    unit: "per asset",
    turnaround: "24–48 hours",
    revisions: "2 revisions",
    deliverables: [
      "Logos: ₹500–₹600 · Graphics: ₹400–₹550",
      "High-resolution PNG & transparent exports",
      "Matched color palette & typography",
      "Consistent across YouTube, X & Discord",
    ],
  },
  {
    id: "banners-streamer",
    contactService: "streamer-pack",
    category: "Design & Branding",
    title: "Banners & Streamer Packs",
    summary:
      "Complete channel visual identity—YouTube banners (₹1,000–₹1,500) or full OBS streamer packs with overlays, alerts, screens, and panels.",
    price: "₹2,500 – ₹4,000",
    unit: "full pack",
    turnaround: "3–5 days",
    revisions: "2 revisions",
    deliverables: [
      "Channel banners & safe-zone crops",
      "Starting Soon, BRB & Offline screens",
      "Stream overlays, facecam & panels",
      "Organized OBS-ready folder delivery",
    ],
  },
];

const SHORTS_BUNDLES = [
  {
    name: "Starter",
    clips: 10,
    price: 2600,
    perClip: 260,
    cadence: "Flexible monthly delivery",
    featured: false,
  },
  {
    name: "Creator",
    clips: 15,
    price: 3600,
    perClip: 240,
    cadence: "Ideal for 3–4 posts / week",
    featured: false,
  },
  {
    name: "Growth",
    clips: 20,
    price: 4500,
    perClip: 225,
    cadence: "Daily reach with queue priority",
    featured: true,
  },
  {
    name: "Pro",
    clips: 30,
    price: 6600,
    perClip: 220,
    cadence: "Dedicated editor & daily drops",
    featured: false,
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Send your brief",
    description:
      "Share raw footage via Google Drive, Dropbox, or Frame.io along with pacing notes and a style reference. Files are checked within 2 hours.",
  },
  {
    step: "02",
    title: "First cut delivery",
    description:
      "A dedicated lead editor shapes the cut, mixes audio, and grades the footage. Shorts arrive under 24h; long-form cuts within 48–72h.",
  },
  {
    step: "03",
    title: "Timestamped revisions",
    description:
      "Review on a private link and leave frame-accurate comments. Every project includes 2 structured revision rounds turned around in 12–24h.",
  },
  {
    step: "04",
    title: "Master handover",
    description:
      "Receive watermark-free 4K H.265 or ProRes exports plus 30-day encrypted backups. Native project files (.prproj / .aep / .drp) optional.",
  },
];

const DELIVERY_SPECS = [
  { label: "Web & social codecs", value: "4K / 1080p H.264 & H.265 (.mp4)" },
  { label: "Broadcast & archive", value: "Apple ProRes 422 / 422 HQ (.mov)" },
  { label: "Audio loudness target", value: "-14 LUFS · Clean EQ & SFX" },
  { label: "Backup retention", value: "30 days encrypted storage" },
  { label: "Project file handover", value: "Optional (+40% of edit rate)" },
  { label: "Rush priority slot", value: "12-hour turnaround (+35%)" },
];

export default function ServicesClient() {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>("All");

  const filteredServices = useMemo(() => {
    if (activeCategory === "All") return SERVICES;
    return SERVICES.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const serviceSchema = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Service",
      serviceType: "Video Editing & Post Production",
      name: "OneFrame Studios — Video Editing & Design Services",
      description:
        "Professional video editing, Shorts & Reels bundles, cinematic editing, color grading, VFX, thumbnails, and streamer branding packs.",
      provider: {
        "@type": "Organization",
        name: "OneFrame Studios",
        url: "https://oneframestudios.com",
      },
      areaServed: "Worldwide",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Post-Production Services",
        itemListElement: SERVICES.map((service, index) => ({
          "@type": "Offer",
          position: index + 1,
          itemOffered: {
            "@type": "Service",
            name: service.title,
            description: service.summary,
          },
          priceSpecification: {
            "@type": "PriceSpecification",
            priceCurrency: "INR",
            description: `${service.price} ${service.unit}`,
          },
        })),
      },
    }),
    []
  );

  return (
    <div className="min-h-screen bg-[#030303] text-white pt-28 md:pt-32 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />

      {/* ══════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════ */}
      <section className="px-6 pb-20 md:pb-24 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-10 bg-[#007fd4]" />
              <span className="text-[#38bdf8] text-xs font-semibold tracking-wider">
                Services &amp; Rate Card
              </span>
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.06] text-white"
              style={{ textWrap: "balance" }}
            >
              Post-production priced clearly, delivered on time.
            </h1>

            <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
              From daily Shorts and YouTube edits to color grading, VFX, and complete channel branding—every package includes a dedicated lead editor, balanced audio, and two revision rounds.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                href="/#contact"
                prefetch={false}
                className="h-11 px-6 rounded-lg bg-[#007fd4] hover:bg-[#008cf2] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Start a Project</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/projects"
                prefetch={false}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap group"
              >
                <span>View selected work</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            <div className="pt-6 border-t border-white/[0.08] grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <div className="text-lg sm:text-xl font-bold text-white font-mono tabular-nums">
                  &lt; 24h
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">Shorts &amp; thumbnails</div>
              </div>
              <div>
                <div className="text-lg sm:text-xl font-bold text-white font-mono tabular-nums">
                  2 rounds
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">Revisions included</div>
              </div>
              <div>
                <div className="text-lg sm:text-xl font-bold text-white font-mono tabular-nums">
                  4K Master
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">H.265 or ProRes</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="rounded-2xl overflow-hidden border border-white/[0.09] bg-[#080B10]">
              <div className="aspect-[16/9] w-full overflow-hidden bg-zinc-950">
                <img
                  src="/images/services-editing-suite.jpg"
                  alt="OneFrame Studios post-production editing desk with dual calibrated displays"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="px-5 py-3.5 border-t border-white/[0.07] flex items-center justify-between gap-4 text-xs text-zinc-400">
                <span>OneFrame Finishing Suite · New Delhi &amp; Remote</span>
                <span className="font-mono tabular-nums text-zinc-500 shrink-0">
                  Rec.709 · 4K 60fps
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          THREE CORE PILLARS (Visual Showcase)
      ══════════════════════════════════════════════ */}
      <section className="px-6 py-20 border-b border-white/[0.06] bg-[#050608]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#38bdf8] tracking-wider mb-2">
                Core Disciplines
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Built around the content you ship every week.
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-sm">
              Select a discipline below to filter matching packages and turnaround windows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILLARS.map((pillar) => {
              const isSelected = activeCategory === pillar.filter;
              return (
                <button
                  key={pillar.index}
                  type="button"
                  onClick={() => {
                    setActiveCategory(pillar.filter);
                    document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`group text-left rounded-2xl overflow-hidden border transition-colors cursor-pointer flex flex-col bg-[#080B10] ${
                    isSelected
                      ? "border-[#007fd4]"
                      : "border-white/[0.08] hover:border-white/[0.2]"
                  }`}
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-zinc-950">
                    <img
                      src={pillar.image}
                      alt={pillar.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <span className="font-mono text-xs text-[#38bdf8] tabular-nums">
                          {pillar.index}.
                        </span>
                        <span className="font-mono text-xs text-zinc-400 tabular-nums">
                          {pillar.price}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-white tracking-tight">
                        {pillar.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
                        {pillar.caption}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 group-hover:text-white transition-colors">
                      <span>Filter packages</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          FILTERABLE SERVICE CATALOG
      ══════════════════════════════════════════════ */}
      <section id="catalog" className="px-6 py-20 md:py-24 scroll-mt-24">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
            <div>
              <p className="text-xs font-semibold text-[#38bdf8] tracking-wider mb-2">
                Full Catalog
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Packages &amp; starting rates
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Filter services by discipline"
              className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] overflow-x-auto max-w-full"
            >
              {CATEGORIES.map((category) => {
                const active = activeCategory === category;
                const count =
                  category === "All"
                    ? SERVICES.length
                    : SERVICES.filter((s) => s.category === category).length;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(category)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-[#007fd4] text-white"
                        : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? "text-white/80" : "text-zinc-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="flex flex-col rounded-2xl bg-[#080B10] border border-white/[0.08] hover:border-white/[0.18] transition-colors p-6 sm:p-7"
              >
                <div className="flex items-center justify-between gap-3 text-xs text-zinc-500 mb-4">
                  <span>{service.category}</span>
                  <span className="font-mono tabular-nums">
                    {service.turnaround} · {service.revisions}
                  </span>
                </div>

                <h3 className="text-xl font-semibold text-white tracking-tight">
                  {service.title}
                </h3>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-white font-mono tabular-nums">
                    {service.price}
                  </span>
                  <span className="text-xs text-zinc-500">{service.unit}</span>
                </div>

                <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
                  {service.summary}
                </p>

                <ul className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 flex-1">
                  {service.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-[13px] text-zinc-300 leading-snug"
                    >
                      <Check className="w-4 h-4 text-[#38bdf8] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7 pt-5 border-t border-white/[0.07]">
                  <Link
                    href={`/contact?service=${encodeURIComponent(service.contactService)}`}
                    prefetch={false}
                    className="w-full h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-[#007fd4] border border-white/[0.1] hover:border-[#007fd4] text-sm font-medium text-white inline-flex items-center justify-between transition-colors whitespace-nowrap"
                  >
                    <span>Book {service.title.split(" ")[0]}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          SHORTS & REELS BUNDLES
      ══════════════════════════════════════════════ */}
      <section className="px-6 py-20 border-y border-white/[0.06] bg-[#050608]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold text-[#38bdf8] tracking-wider mb-2">
                Volume Savings
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Shorts &amp; Reels monthly bundles
              </h2>
            </div>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              Lock lower per-clip pricing with reserved editing slots, consistent caption styling, and 24-hour delivery priority.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SHORTS_BUNDLES.map((bundle) => (
              <div
                key={bundle.name}
                className={`rounded-2xl p-6 flex flex-col justify-between bg-[#080B10] border transition-colors ${
                  bundle.featured
                    ? "border-[#007fd4]"
                    : "border-white/[0.08] hover:border-white/[0.18]"
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3 mb-4">
                    <h3 className="text-lg font-semibold text-white">{bundle.name}</h3>
                    {bundle.featured && (
                      <span className="text-xs font-medium text-[#38bdf8]">
                        Recommended
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white font-mono tabular-nums">
                      ₹{bundle.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-zinc-500">
                      / {bundle.clips} clips
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-zinc-400 font-mono tabular-nums">
                    ₹{bundle.perClip} per short · 2 revisions each
                  </p>
                  <p className="mt-4 pt-4 border-t border-white/[0.07] text-xs text-zinc-400 leading-relaxed">
                    {bundle.cadence}
                  </p>
                </div>

                <Link
                  href={`/contact?service=shorts&bundle=${encodeURIComponent(bundle.name)}`}
                  prefetch={false}
                  className={`mt-6 h-10 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    bundle.featured
                      ? "bg-[#007fd4] hover:bg-[#008cf2] text-white"
                      : "bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white"
                  }`}
                >
                  <span>Choose {bundle.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          WORKFLOW & DELIVERY STANDARDS
      ══════════════════════════════════════════════ */}
      <section className="px-6 py-20 md:py-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* 4-Step Workflow */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#38bdf8] tracking-wider mb-2">
              How It Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-10">
              From raw footage to final master in four steps.
            </h2>

            <ol className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="py-6 grid grid-cols-12 gap-4 items-start"
                >
                  <span className="col-span-2 sm:col-span-1 font-mono text-xs text-[#38bdf8] tabular-nums pt-1">
                    {item.step}.
                  </span>
                  <div className="col-span-10 sm:col-span-11">
                    <h3 className="text-base sm:text-lg font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed max-w-xl">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Delivery Specs Table */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#080B10] border border-white/[0.08] p-6 sm:p-8">
              <p className="text-xs font-semibold text-[#38bdf8] tracking-wider mb-2">
                Delivery Standards
              </p>
              <h3 className="text-xl font-bold text-white tracking-tight mb-6">
                Technical specs included with every order.
              </h3>

              <dl className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                {DELIVERY_SPECS.map((spec) => (
                  <div
                    key={spec.label}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-xs sm:text-[13px]"
                  >
                    <dt className="text-zinc-400">{spec.label}</dt>
                    <dd className="text-white font-medium font-mono tabular-nums sm:text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-6 text-xs text-zinc-500 leading-relaxed">
                Billing in INR (UPI, bank transfer, cards with GST invoices) or USD for international clients. 50% advance secures your slot; balance due upon draft approval.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          BOTTOM CTA
      ══════════════════════════════════════════════ */}
      <section className="px-6 pt-4">
        <div className="max-w-7xl mx-auto rounded-2xl bg-[#080B10] border border-white/[0.09] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: "balance" }}
            >
              Need a custom quote or monthly retainer?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-zinc-400 leading-relaxed">
              Multi-video retainers and agency white-label pipelines unlock 10%–25% lower per-video rates. Tell us your volume and timeline.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              href="/#contact"
              prefetch={false}
              className="h-11 px-6 rounded-lg bg-[#007fd4] hover:bg-[#008cf2] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>Request Custom Quote</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/#faq"
              prefetch={false}
              className="h-11 px-5 rounded-lg border border-white/[0.12] hover:border-white/[0.25] text-sm font-medium text-zinc-200 hover:text-white inline-flex items-center transition-colors whitespace-nowrap"
            >
              Read FAQ
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}