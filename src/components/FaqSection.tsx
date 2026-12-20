"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Search, X } from "lucide-react";

export type FaqCategory = "All" | "Turnaround" | "Delivery" | "Pricing";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "All">;
  question: string;
  answer: string;
  detail: string;
}

const FAQ_ITEMS: FaqItem[] = [
  // Turnaround & Process
  {
    id: "turnaround-standard",
    category: "Turnaround",
    question: "What are your typical post-production turnaround times?",
    answer:
      "Short-form edits (Reels, TikToks, YouTube Shorts) are delivered within 24 hours of receiving your brief and footage. Standard YouTube videos (5–15 minutes) take 48–72 hours, gaming montages take 2–4 days depending on VFX complexity, and cinematic commercial edits take 4–7 business days.",
    detail: "Rush 12-hour priority slots are available on request for an additional 35% expediting fee.",
  },
  {
    id: "turnaround-kickoff",
    category: "Turnaround",
    question: "How do I send raw footage and kick off a project?",
    answer:
      "Once your booking is confirmed and the advance is settled, you receive a private upload link via Google Drive, Dropbox, or Frame.io along with a short creative brief covering pacing, reference videos, music mood, and target aspect ratios. We verify every file within 2 hours and assign a dedicated lead editor.",
    detail: "Proxy files, 4K LOG clips, and raw OBS stream recordings are all supported seamlessly.",
  },
  {
    id: "turnaround-revisions",
    category: "Turnaround",
    question: "How many revision rounds are included in every edit?",
    answer:
      "Every single edit includes 2 structured revision rounds at no extra cost. You review the draft directly on a frame-accurate link and leave timestamped notes (for example, 'At 00:35 tighten the cut and add a subtle zoom'). Most revision cycles are turned around within 12–24 hours.",
    detail: "Additional rounds beyond the included two are billed transparently at ₹250–₹500 per round depending on scope.",
  },
  {
    id: "turnaround-retainer",
    category: "Turnaround",
    question: "Can you handle ongoing weekly uploads or monthly retainers?",
    answer:
      "Yes. Creators and brands on monthly retainers get reserved editing capacity, a consistent lead editor who learns your channel style, faster queue priority, and unified Slack, Discord, or WhatsApp updates for every deliverable.",
    detail: "Retainer schedules cover 10 to 30+ Shorts/month or 4 to 8 long-form episodes/month.",
  },

  // Delivery & Formats
  {
    id: "delivery-formats",
    category: "Delivery",
    question: "Which video codecs, resolutions, and aspect ratios do you deliver?",
    answer:
      "Standard web masters are exported in 4K UHD (3840×2160) or 1080p Full HD at 23.976, 30, or 60 fps using high-bitrate H.264/H.265 (.mp4) tuned for YouTube, Instagram Reels, TikTok, and X. For broadcast, agencies, or archival grading, we also export Apple ProRes 422 / 422 HQ (.mov) upon request.",
    detail: "Multi-aspect repurposing (16:9, 9:16 vertical, 1:1 square) can be bundled from a single master timeline.",
  },
  {
    id: "delivery-audio",
    category: "Delivery",
    question: "How is audio mixed and what about music licensing?",
    answer:
      "Every edit is cleaned, EQ-balanced, compressed, and loudness-normalized to platform standards (-14 LUFS for YouTube and social streams) with layered sound effects and impact risers. We use royalty-free tracks from licensed libraries or any cleared music track you supply so your uploads remain monetization-safe.",
    detail: "Separate dialogue, music, and SFX stems (24-bit / 48kHz WAV) are available on commercial projects.",
  },
  {
    id: "delivery-project-files",
    category: "Delivery",
    question: "Do I receive the editable Premiere Pro, After Effects, or Resolve files?",
    answer:
      "Final deliverables cover rendered master videos by default. If your team needs native editable project files (.prproj, .aep, .drp) plus custom mogrts, LUTs, and collected media assets for future localization or in-house tweaks, you can add a Project File Handover for 40% of the edit price.",
    detail: "Handover packages are neatly folder-organized and verified to open without missing media links.",
  },
  {
    id: "delivery-storage",
    category: "Delivery",
    question: "How are final files delivered and how long do you keep backups?",
    answer:
      "Finished exports are delivered watermark-free via high-speed Google Drive or Frame.io download links with full checksum verification. We retain encrypted project backups and master exports for 30 days after final delivery in case you need a re-export, format swap, or clean version without captions.",
    detail: "Strict NDAs and zero-leak confidentiality are honored automatically for unreleased launches and sponsor spots.",
  },

  // Pricing & Billing
  {
    id: "pricing-rates",
    category: "Pricing",
    question: "How is pricing structured across your editing services?",
    answer:
      "Rates are fixed and quoted upfront before editing starts: YouTube Thumbnails start at ₹200–250, Shorts/Reels editing at ₹250–300 per clip, YouTube long-form editing at ₹550–850 per 5 minutes, Graphic Design at ₹400–550, Logo Design at ₹500–600, Channel Banners at ₹1,000–1,500, Cinematic Editing at ₹2,500 per minute, and complete Streamer Packs at ₹2,500–4,000.",
    detail: "Shorts bundles bring unit rates down: Starter (10 · ₹2,600), Creator (15 · ₹3,600), Growth (20 · ₹4,500), and Pro (30 · ₹6,600).",
  },
  {
    id: "pricing-deposits",
    category: "Pricing",
    question: "Do you require an upfront deposit before starting work?",
    answer:
      "Yes — we collect a 50% advance to lock your editor and timeline slot. Once you watch the review draft, request any changes, and approve the cut, the remaining 50% balance is settled right before we release the final unwatermarked master downloads.",
    detail: "Monthly retainer clients can choose bi-weekly or single monthly milestone billing after the first month.",
  },
  {
    id: "pricing-methods",
    category: "Pricing",
    question: "Which payment methods and currencies do you accept?",
    answer:
      "Indian clients can pay seamlessly via UPI, IMPS/NEFT bank transfer, or debit/credit cards with GST-ready itemized invoices. International creators and agencies are billed cleanly in USD via bank wire, PayPal, or card checkout with zero hidden conversion surprises.",
    detail: "Every order automatically generates a PDF invoice and receipt inside your Client Portal.",
  },
  {
    id: "pricing-discounts",
    category: "Pricing",
    question: "Do you offer bulk discounts or a cancellation policy?",
    answer:
      "Yes — multi-video bundles and ongoing retainers automatically unlock 10%–25% lower per-video rates, plus seasonal coupon codes on featured packages. If you cancel before editing begins, 100% of your advance is refunded; if work is already in progress, we bill only for completed milestones.",
    detail: "Custom agency white-label quotes are available for production houses managing 20+ deliverables a month.",
  },
];

const CATEGORIES: FaqCategory[] = ["All", "Turnaround", "Delivery", "Pricing"];

const STUDIO_SPECS = [
  { label: "Shorts turnaround", value: "Under 24 hours" },
  { label: "Master codecs", value: "4K H.265 · ProRes" },
  { label: "Included revisions", value: "2 rounds / edit" },
  { label: "Booking structure", value: "50% advance · 50% final" },
];

export default function FaqSection() {
  const [category, setCategory] = useState<FaqCategory>("All");
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>(["turnaround-standard"]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleOpen =
    filtered.length > 0 && filtered.every((item) => openIds.includes(item.id));

  const toggleAllVisible = () => {
    if (allVisibleOpen) {
      const visibleSet = new Set(filtered.map((item) => item.id));
      setOpenIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setOpenIds((prev) => Array.from(new Set([...prev, ...filtered.map((item) => item.id)])));
    }
  };

  const faqSchema = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${item.answer} ${item.detail}`,
        },
      })),
    }),
    []
  );

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="py-24 md:py-32 relative z-10 bg-[#050608] border-y border-white/[0.06]"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Summary Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-8">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <span className="h-[1px] w-10 bg-[#007fd4]" />
                <span className="text-[#38bdf8] text-xs font-semibold tracking-wider">
                  Client Guide
                </span>
              </div>
              <h2
                id="faq-heading"
                className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.08] text-white"
                style={{ textWrap: "balance" }}
              >
                Answers before you book a cut.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md">
                Clear details on turnaround windows, export codecs, revision rounds, and transparent pricing across every OneFrame package.
              </p>
            </div>

            {/* Quick Reference Specs (Hairline-divided, zero pills) */}
            <dl className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {STUDIO_SPECS.map((spec) => (
                <div
                  key={spec.label}
                  className="py-3.5 flex items-center justify-between gap-4 text-xs sm:text-[13px]"
                >
                  <dt className="text-zinc-400">{spec.label}</dt>
                  <dd className="text-white font-medium font-mono tabular-nums text-right">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-3">
              <p className="text-xs text-zinc-400">
                Have a custom scope, documentary timeline, or agency retainer?
              </p>
              <Link
                href="/contact"
                prefetch={false}
                className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-[#38bdf8] transition-colors w-fit group"
              >
                <span>Talk to a producer</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Right Interactive FAQ Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Search & Category Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
              <div
                role="tablist"
                aria-label="Filter FAQ by category"
                className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] overflow-x-auto no-scrollbar w-fit max-w-full"
              >
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  const count =
                    cat === "All"
                      ? FAQ_ITEMS.length
                      : FAQ_ITEMS.filter((i) => i.category === cat).length;
                  return (
                    <button
                      key={cat}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? "bg-[#007fd4] text-white"
                          : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                      }`}
                    >
                      <span>{cat}</span>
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

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search codecs, UPI, rush..."
                    aria-label="Search frequently asked questions"
                    className="w-full h-9 pl-8 pr-8 rounded-lg bg-[#0A0D13] border border-white/[0.09] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#007fd4] transition-colors"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {filtered.length > 1 && (
                  <button
                    type="button"
                    onClick={toggleAllVisible}
                    className="text-xs font-medium text-zinc-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {allVisibleOpen ? "Collapse all" : "Expand all"}
                  </button>
                )}
              </div>
            </div>

            {/* Accordion List */}
            {filtered.length === 0 ? (
              <div className="py-16 text-center border border-white/[0.07] rounded-2xl bg-white/[0.015] space-y-3">
                <p className="text-sm font-medium text-white">
                  No questions match &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-zinc-400">
                  Try another keyword like &ldquo;4K&rdquo;, &ldquo;revision&rdquo;, &ldquo;ProRes&rdquo;, or &ldquo;advance&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                  }}
                  className="mt-1 inline-flex items-center px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
                {filtered.map((item, idx) => {
                  const isOpen = openIds.includes(item.id);
                  const panelId = `faq-panel-${item.id}`;
                  const buttonId = `faq-trigger-${item.id}`;
                  return (
                    <div key={item.id} className="group">
                      <h3 className="m-0">
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleItem(item.id)}
                          className="w-full py-6 text-left flex items-start justify-between gap-6 cursor-pointer transition-colors"
                        >
                          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
                            <span
                              className={`font-mono text-xs tabular-nums pt-1 shrink-0 transition-colors ${
                                isOpen ? "text-[#38bdf8]" : "text-zinc-500 group-hover:text-zinc-300"
                              }`}
                            >
                              {String(idx + 1).padStart(2, "0")}.
                            </span>
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex items-center gap-2 text-xs text-zinc-500">
                                <span>{item.category}</span>
                              </div>
                              <span
                                className={`block text-base sm:text-lg font-semibold tracking-tight leading-snug transition-colors ${
                                  isOpen
                                    ? "text-white"
                                    : "text-zinc-200 group-hover:text-white"
                                }`}
                              >
                                {item.question}
                              </span>
                            </div>
                          </div>

                          <span
                            aria-hidden="true"
                            className={`mt-1 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-200 ${
                              isOpen
                                ? "bg-[#007fd4] border-[#007fd4] text-white"
                                : "bg-white/[0.03] border-white/[0.1] text-zinc-400 group-hover:text-white group-hover:border-white/[0.2]"
                            }`}
                          >
                            <Plus
                              className={`w-4 h-4 transition-transform duration-200 ease-out ${
                                isOpen ? "rotate-45" : "rotate-0"
                              }`}
                            />
                          </span>
                        </button>
                      </h3>

                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                          isOpen
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="pb-6 pl-9 sm:pl-11 pr-2 sm:pr-14 space-y-3">
                            <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-2xl">
                              {item.answer}
                            </p>
                            <p className="text-xs text-zinc-500 leading-relaxed max-w-2xl">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
