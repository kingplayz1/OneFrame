"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import VerifiedEmailField, { type EmailVerifyState } from "./VerifiedEmailField";
import {
  DEFAULT_PUBLIC_SITE_CONFIG,
  type PublicSiteConfig,
} from "@/lib/site-config-defaults";

const SERVICE_OPTIONS = [
  { id: "gaming", label: "YouTube / Gaming" },
  { id: "shorts", label: "Shorts & Reels" },
  { id: "cinematic", label: "Cinematic Edit" },
  { id: "color-vfx", label: "Color & VFX" },
  { id: "branding", label: "Thumbnails & Brand" },
  { id: "retainer", label: "Monthly Retainer" },
];

const BUDGET_OPTIONS = [
  "Under ₹5,000",
  "₹5,000 – ₹15,000",
  "₹15,000 – ₹50,000",
  "₹50,000+ / Custom",
];

const TIMELINE_OPTIONS = [
  "Standard (24–72 hours)",
  "This Week",
  "Rush (12-hour priority)",
  "Ongoing Monthly",
];

export default function InitiateContactSection({
  siteConfig,
}: {
  siteConfig?: PublicSiteConfig;
}) {
  const studioEmail = siteConfig?.contactEmail || DEFAULT_PUBLIC_SITE_CONFIG.contactEmail;
  const studioAddress = siteConfig?.contactAddress || DEFAULT_PUBLIC_SITE_CONFIG.contactAddress;
  const studioPhone = siteConfig?.contactPhone?.trim() || "";
  const discordUrl = siteConfig?.socialDiscord?.trim() || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState("gaming");
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[0]);
  const [details, setDetails] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [emailVerify, setEmailVerify] = useState<EmailVerifyState>({
    checking: false,
    checkedEmail: "",
    valid: null,
  });
  const [verifyResetKey, setVerifyResetKey] = useState(0);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(studioEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedDetails = details.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (emailVerify.checkedEmail === trimmedEmail.toLowerCase() && emailVerify.valid === false) {
      setError(emailVerify.message || "Please fix your email address before submitting.");
      return;
    }
    if (trimmedDetails.length < 10) {
      setError("Please share a brief description of your video or project link.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          service,
          budget,
          timeline,
          details: trimmedDetails,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not send your brief. Please try again.");
      }
      setSubmittedRef(typeof data.id === "string" ? data.id : "RECEIVED");
      setName("");
      setEmail("");
      setDetails("");
      setService("gaming");
      setBudget(BUDGET_OPTIONS[1]);
      setTimeline(TIMELINE_OPTIONS[0]);
      setVerifyResetKey((k) => k + 1);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while sending your brief."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="initiate-contact-heading"
      className="py-24 md:py-32 px-6 relative z-10 bg-[#030303]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left Editorial Summary & Direct Info */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-10">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <span className="h-[1px] w-10 bg-[#007fd4]" />
                <span className="text-[#38bdf8] text-xs font-semibold tracking-wider">
                  Start a Project
                </span>
              </div>

              <h2
                id="initiate-contact-heading"
                className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.06] text-white"
                style={{ textWrap: "balance" }}
              >
                Ready to cut your next release?
              </h2>

              <p className="mt-5 text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md">
                Send your scope, raw footage link, and preferred deadline. A producer reviews every brief and replies within 24 hours with a fixed quote and editor slot.
              </p>

              {/* Hairline Key Commitments */}
              <dl className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                <div className="py-4 flex items-baseline justify-between gap-6">
                  <dt className="text-xs sm:text-sm text-zinc-400">First reply</dt>
                  <dd className="text-sm font-semibold text-white font-mono tabular-nums text-right">
                    Within 24 hours
                  </dd>
                </div>
                <div className="py-4 flex items-baseline justify-between gap-6">
                  <dt className="text-xs sm:text-sm text-zinc-400">Revisions included</dt>
                  <dd className="text-sm font-semibold text-white font-mono tabular-nums text-right">
                    2 rounds per edit
                  </dd>
                </div>
                <div className="py-4 flex items-baseline justify-between gap-6">
                  <dt className="text-xs sm:text-sm text-zinc-400">Payment structure</dt>
                  <dd className="text-sm font-semibold text-white font-mono tabular-nums text-right">
                    50% advance · 50% final
                  </dd>
                </div>
              </dl>
            </div>

            {/* Direct Channels */}
            <div className="space-y-5 pt-2">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3 py-3 border-b border-white/[0.08]">
                  <a
                    href={`mailto:${studioEmail}`}
                    className="flex items-center gap-3 text-sm text-zinc-200 hover:text-white transition-colors min-w-0"
                  >
                    <Mail className="w-4 h-4 text-[#38bdf8] shrink-0" />
                    <span className="truncate">{studioEmail}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy studio email address"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {studioPhone && (
                  <a
                    href={`tel:${studioPhone.replace(/[^\d+]/g, "")}`}
                    className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300 hover:text-white transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#38bdf8] shrink-0" />
                    <span className="font-mono tabular-nums">{studioPhone}</span>
                  </a>
                )}

                {discordUrl && (
                  <a
                    href={discordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300 hover:text-white transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#38bdf8] shrink-0" />
                    <span>Join our Discord server</span>
                  </a>
                )}

                <div className="flex items-center gap-3 text-xs sm:text-sm text-zinc-400 pt-1">
                  <MapPin className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>{studioAddress} · Serving creators &amp; brands worldwide</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                <Link
                  href="/services"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-[#38bdf8] transition-colors group whitespace-nowrap"
                >
                  <span>Compare packages & pricing</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/contact"
                  prefetch={false}
                  className="text-sm text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
                >
                  Open full brief page
                </Link>
              </div>
            </div>
          </div>

          {/* Right Quick Project Brief Form */}
          <div className="lg:col-span-7">
            <div className="h-full rounded-2xl bg-[#080B10] border border-white/[0.09] p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
              {submittedRef ? (
                <div className="py-10 sm:py-14 max-w-md mx-auto text-center space-y-5">
                  <div className="w-12 h-12 rounded-xl bg-[#007fd4]/15 border border-[#007fd4]/35 flex items-center justify-center mx-auto text-[#38bdf8]">
                    <Check className="w-6 h-6" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold tracking-tight text-white">
                      Brief received
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      We&apos;ve logged your project inquiry. Our producer will follow up within 24 hours with scope, pricing, and delivery timing.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 rounded-lg">
                    <span>Ref:</span>
                    <span className="text-white">{submittedRef}</span>
                  </div>
                  <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="h-10 px-5 rounded-lg bg-[#007fd4] hover:bg-[#008cf2] text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Send another brief
                    </button>
                    <Link
                      href="/services"
                      prefetch={false}
                      className="text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
                    >
                      Browse services
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-white/[0.08]">
                    <div>
                      <h3 className="text-lg font-semibold text-white tracking-tight">
                        Quick project brief
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        Takes under a minute. No account required.
                      </p>
                    </div>
                    <span className="text-xs text-zinc-500 whitespace-nowrap shrink-0">
                      * Required
                    </span>
                  </div>

                  {/* Honeypot field */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  {/* Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor="home-contact-name"
                        className="block text-xs font-medium text-zinc-300"
                      >
                        Your name *
                      </label>
                      <input
                        id="home-contact-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Sharma"
                        className="w-full h-11 px-3.5 rounded-lg bg-[#030508] border border-white/[0.1] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#007fd4] transition-colors"
                      />
                    </div>
                    <VerifiedEmailField
                      id="home-contact-email"
                      label="Email address *"
                      value={email}
                      onChange={setEmail}
                      onStatusChange={setEmailVerify}
                      resetSignal={verifyResetKey}
                    />
                  </div>

                  {/* Service Selection */}
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-zinc-300">
                      What do you need edited?
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Service type"
                      className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                    >
                      {SERVICE_OPTIONS.map((opt) => {
                        const selected = service === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setService(opt.id)}
                            className={`h-10 px-3 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer whitespace-nowrap truncate ${
                              selected
                                ? "bg-[#007fd4]/15 border-[#007fd4] text-white"
                                : "bg-[#030508] border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/[0.2]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Budget & Timeline */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor="home-contact-budget"
                        className="block text-xs font-medium text-zinc-300"
                      >
                        Estimated budget
                      </label>
                      <select
                        id="home-contact-budget"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg bg-[#030508] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#007fd4] transition-colors cursor-pointer"
                      >
                        {BUDGET_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-[#090C12] text-white">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="home-contact-timeline"
                        className="block text-xs font-medium text-zinc-300"
                      >
                        Target turnaround
                      </label>
                      <select
                        id="home-contact-timeline"
                        value={timeline}
                        onChange={(e) => setTimeline(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg bg-[#030508] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#007fd4] transition-colors cursor-pointer"
                      >
                        {TIMELINE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-[#090C12] text-white">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Brief */}
                  <div className="space-y-2">
                    <label
                      htmlFor="home-contact-details"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Project brief & reference links *
                    </label>
                    <textarea
                      id="home-contact-details"
                      required
                      rows={4}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Tell us the video length, style or reference link, and where it will be published..."
                      className="w-full p-3.5 rounded-lg bg-[#030508] border border-white/[0.1] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#007fd4] transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
                    >
                      {error}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Zero obligation. Fixed quote confirmed before any deposit.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-11 px-6 rounded-lg bg-[#007fd4] hover:bg-[#008cf2] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Project Brief</span>
                          <Send className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
