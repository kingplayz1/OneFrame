"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Play, Pause, Activity, Aperture, Film, MonitorPlay,
  ArrowRight, ArrowUpRight, ChevronDown
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { motion, MotionConfig, useScroll, useTransform, AnimatePresence } from "framer-motion";
import FaqSection from "@/components/FaqSection";
import InitiateContactSection from "@/components/InitiateContactSection";
import {
  HeroEntrance,
  RevealBlock,
  ScrollProgressRail,
  StaggerGrid,
  StaggerItem,
} from "@/components/MotionPrimitives";
import type { PublicSiteConfig } from "@/lib/site-config-defaults";

/* ── Animation easing ── */
const STUDIO_EASE = [0.16, 1, 0.3, 1] as const;


/* ── Animated counter ── */
function Counter({ to, suffix = "" }: { to: number | string; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const target = typeof to === 'string' ? parseInt(to) : to;
  const isNumber = !isNaN(target);

  useEffect(() => {
    if (!isNumber) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        let start = 0;
        const step = Math.ceil(target / 60);
        const timer = setInterval(() => {
          start += step;
          if (start >= target) { setCount(target); clearInterval(timer); }
          else setCount(start);
        }, 16);
        observer.disconnect();
      }
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, isNumber]);

  if (!isNumber) return <span>{to}{suffix}</span>;
  return <span ref={ref}>{count}{suffix}</span>;
}

const services = [
  { title: "Gaming Edits", desc: "High-energy gameplay montages, frag movies, and highlight reels engineered to go viral. Fast cuts, synced beats, and insane transitions.", icon: <Activity size={24} /> },
  { title: "Cinematic Montages", desc: "Story-driven edits with Hollywood-grade color, immersive sound design, and emotionally charged pacing that keeps viewers locked in.", icon: <Film size={24} /> },
  { title: "Stream Highlights", desc: "Your best moments, carved out and packaged into shareable clips and YouTube-ready compilations that grow your channel.", icon: <MonitorPlay size={24} /> },
  { title: "Motion & Thumbnails", desc: "Eye-catching animated intros, lower thirds, transitions, and scroll-stopping thumbnails that get the click every time.", icon: <Aperture size={24} /> },
];

const clients = ["Minecraft", "Valorant", "Fortnite", "GTA V", "Call of Duty", "Warzone", "Apex Legends", "Roblox", "FIFA", "Rocket League"];

/* ── Hero text elements for SEO text-to-HTML ratio ── */
const heroHeadline = "Award-Winning Video Editing & Post-Production Studio";
const heroTagline = "Crafting cinematic visual experiences that captivate and inspire. Specialists in gaming edits, color grading, VFX, cinematic montages, music videos, and social media content.";

function cleanUrl(url: string | null): string {
  if (!url) return "";
  let cleaned = url.trim();
  cleaned = cleaned.replace(/^[ "'“”`]+|[ "'“”`]+$/g, "").trim();
  return cleaned;
}

type FeaturedProject = {
  id: string;
  title: string;
  category: string;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  editor?: { name: string; slug: string } | null;
}

export default function HomeClient({
  featuredProjects,
  teamCount,
  projectCount,
  siteConfig,
}: {
  featuredProjects: FeaturedProject[],
  teamCount: number,
  projectCount: number,
  siteConfig?: PublicSiteConfig,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [timecode, setTimecode] = useState("00:00:00:00");
  const [playheadPct, setPlayheadPct] = useState(33.3);
  const [activeService, setActiveService] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "28%"]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.04]);

  const stats = [
    { value: `${projectCount && projectCount > 0 ? projectCount : 50}+`, label: "Projects Mastered" },
    { value: `${teamCount && teamCount > 0 ? teamCount : 3}`, label: "Elite Artists" },
    { value: "4K+", label: "Native Resolution" },
    { value: "< 24h", label: "Typical Turnaround" },
  ];

  /* Timecode & animated scrubber playhead */
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      let f = 0, s = 0, m = 0;
      interval = setInterval(() => {
        f++;
        if (f >= 24) { f = 0; s++; }
        if (s >= 60) { s = 0; m++; }
        setTimecode(`01:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`);
        setPlayheadPct((prev) => (prev >= 98 ? 4 : prev + 0.35));
      }, 1000 / 24);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <MotionConfig reducedMotion="user">
    <div className="w-full bg-[#030303] text-white selection:bg-[#007fd4] selection:text-white font-sans">
      <ScrollProgressRail />

      {/* ── Global Cinematic Grain ── */}
      <div className="fixed inset-0 z-50 pointer-events-none opacity-[0.04] mix-blend-overlay"
        style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")' }} />

      {/* ══════════════════════════════════════════════
          HERO — Immersive Reel Background
      ══════════════════════════════════════════════ */}
      <section ref={heroRef} className="relative h-[100svh] w-full flex items-center justify-center overflow-hidden bg-[#030303]">

        {/* Dynamic Background Video */}
        <motion.div className="absolute inset-0 z-0" style={{ y: heroY, scale: heroScale }}>
          <video
            autoPlay loop muted playsInline
            className="w-full h-full object-cover opacity-[0.45] mix-blend-screen filter contrast-125 saturate-50"
            poster="https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&q=80&w=1920"
          >
            <source src="https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-2256-large.mp4" type="video/mp4" />
          </video>
          {/* Deep Vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#030303_100%)] opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#030303] via-transparent to-[#030303] opacity-80" />
          <div className="absolute inset-0 bg-[#007fd4]/10 mix-blend-color" />
        </motion.div>

        {/* Subtle Grid overlay */}
        <div className="absolute inset-0 z-[1] bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTAgNDBoNDBWMEgwem0zOS0xdjM5SDFWMWgzOHoiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSIgZmlsbC1ydWxlPSJldmVub2RkIi8+PC9zdmc+')] opacity-30 pointer-events-none" />

        {/* Post-Production HUD Specs */}
        <div className="absolute top-32 left-6 md:left-12 z-10 flex flex-col gap-2 pointer-events-none">
          <div className="flex items-center gap-2 bg-red-600/90 backdrop-blur text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-sm w-max">
            <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> LIVE STREAM
          </div>
          <div className="text-white/40 text-[10px] font-mono tracking-widest">SEQ: MAIN_MASTER_V7</div>
          <div className="text-white/40 text-[10px] font-mono tracking-widest">LUT: ARRI_LOGC3_TO_REC709</div>
        </div>

        <div className="absolute top-32 right-6 md:right-12 z-10 flex flex-col items-end gap-2 text-right pointer-events-none hidden sm:flex">
          <div className="text-white/40 text-[10px] font-mono tracking-widest">RES: 8192 x 4320 (8K)</div>
          <div className="text-white/40 text-[10px] font-mono tracking-widest">FPS: 23.976</div>
          <div className="text-white/40 text-[10px] font-mono tracking-widest">AUDIO: 5.1 ATMOS</div>
        </div>

        {/* Hero Central Content */}
        <motion.div className="relative z-10 text-center px-4 max-w-5xl mx-auto flex flex-col items-center mt-12" style={{ opacity: heroOpacity, y: heroTextY }}>

          <HeroEntrance delay={0.05} y={16} className="mb-6 flex items-center justify-center gap-3">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, ease: STUDIO_EASE }}
              className="h-[1px] w-12 origin-right bg-gradient-to-r from-transparent to-[#007fd4]"
            />
            <span className="text-[#007fd4] text-[10px] md:text-xs font-bold tracking-[0.4em] uppercase">Post-Production Studio</span>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, ease: STUDIO_EASE }}
              className="h-[1px] w-12 origin-left bg-gradient-to-l from-transparent to-[#007fd4]"
            />
          </HeroEntrance>

          <HeroEntrance delay={0.14} y={28}>
            <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-[9rem] font-black uppercase tracking-tighter leading-[0.85] text-white drop-shadow-2xl">
              One<span className="text-transparent bg-clip-text bg-gradient-to-br from-gray-200 via-gray-500 to-gray-800">Frame</span>
            </h1>
          </HeroEntrance>

          <HeroEntrance delay={0.26} y={20}>
            <p className="text-sm md:text-base lg:text-lg text-gray-400 font-light tracking-wide mt-8 max-w-2xl mx-auto leading-relaxed">
              We architect cinematic realities. A collective of rogue editors and color scientists operating at the absolute bleeding edge of digital media.
            </p>
          </HeroEntrance>

          {/* CTA Buttons */}
          <HeroEntrance delay={0.38} y={18} className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-12">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.2 }}>
              <Link href="/projects" prefetch={false}
                className="group relative overflow-hidden flex items-center gap-3 bg-white text-black font-black uppercase tracking-widest px-8 py-4 rounded-xl transition-shadow duration-300 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]">
                <span className="relative z-10 flex items-center gap-3">
                  Explore Vault <Play size={16} className="fill-current" />
                </span>
                <div className="absolute inset-0 bg-[#007fd4] transform scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 z-0" />
                <span className="absolute z-10 flex items-center gap-3 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  Explore Vault <Play size={16} className="fill-current" />
                </span>
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.2 }}>
              <Link href="/#contact" prefetch={false}
                className="group flex items-center gap-3 bg-transparent border border-white/20 hover:border-white/60 hover:bg-white/5 text-white font-black uppercase tracking-widest px-8 py-4 rounded-xl transition-colors duration-300 backdrop-blur-md">
                Book Studio <ArrowUpRight size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </Link>
            </motion.div>
          </HeroEntrance>
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} transition={{ duration: 0.8, delay: 0.6 }}
          className="absolute bottom-32 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2">
          <span className="text-[9px] uppercase tracking-[0.3em] font-mono">Scroll</span>
          <ChevronDown size={16} className="animate-bounce" />
        </motion.div>

        {/* Timeline UI (Bottom Edge) */}
        <div className="absolute bottom-0 left-0 right-0 z-20 bg-black/60 backdrop-blur-2xl border-t border-white/10 pt-4 pb-5 px-6 md:px-12 flex flex-col gap-3">
          <div className="flex justify-between items-end mb-1">
            <div className="flex items-center gap-5">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-[#007fd4] hover:bg-[#008cf2] transition-transform hover:scale-105 shadow-[0_0_20px_rgba(0,127,212,0.4)] text-white">
                {isPlaying ? <Pause size={18} className="fill-current" /> : <Play size={18} className="ml-1 fill-current" />}
              </button>
              <div>
                <div className="text-white font-mono text-xl md:text-2xl font-bold leading-none tracking-tight">{timecode}</div>
                <div className="text-[#007fd4] text-[10px] uppercase tracking-[0.2em] font-black mt-1.5">Timeline_V4_Master</div>
              </div>
            </div>
            <div className="hidden md:flex gap-1.5">
              {['V3', 'V2', 'V1', 'A1', 'A2', 'A3'].map(track => (
                <div key={track} className="bg-white/5 border border-white/10 rounded-md px-2.5 py-1 text-[10px] font-mono text-gray-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer">{track}</div>
              ))}
            </div>
          </div>

          {/* Scrubber track */}
          <div className="relative h-8 w-full group cursor-pointer mt-1 flex items-center">
            {/* Track background lines */}
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3QgeD0iMCIgeT0iNCIgd2lkdGg9IjEiIGhlaWdodD0iMiIgZmlsbD0iIzMzMyIvPjwvc3ZnPg==')] opacity-40" />
            <div className="absolute left-0 right-0 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#007fd4] relative shadow-[0_0_10px_#007fd4] transition-[width] duration-75"
                style={{ width: `${playheadPct}%` }}
              >
                <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-r from-transparent to-white/80" />
              </div>
            </div>
            {/* Playhead */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_15px_#fff] transition-[left] duration-75"
              style={{ left: `${playheadPct}%` }}
            >
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] text-black font-black bg-white px-1.5 py-0.5 rounded shadow-lg">
                {timecode.split(':')[3]}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          CLIENT TICKER
      ══════════════════════════════════════════════ */}
      <div className="w-full bg-[#030303] border-b border-white/5 py-10 overflow-hidden relative z-10">
        <div className="absolute left-0 w-32 h-full bg-gradient-to-r from-[#030303] to-transparent z-10" />
        <div className="absolute right-0 w-32 h-full bg-gradient-to-l from-[#030303] to-transparent z-10" />

        <div className="flex whitespace-nowrap animate-ticker gap-24 px-8 opacity-30 hover:opacity-60 transition-opacity duration-500">
          {[1, 2, 3].map((_, idx) => (
            <div key={idx} className="flex gap-24 items-center">
              {clients.map(c => (
                <span key={c} className="text-2xl md:text-3xl font-black uppercase tracking-[0.2em] text-transparent"
                  style={{ WebkitTextStroke: '1px rgba(255,255,255,0.8)' }}>
                  {c}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          CAPABILITIES
      ══════════════════════════════════════════════ */}
      <section className="py-24 md:py-36 relative z-10 overflow-hidden">
        {/* Abstract Ambient Glow */}
        <div className="absolute top-1/2 right-0 -translate-y-1/2 w-[800px] h-[800px] bg-[#007fd4]/5 blur-[200px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 xl:grid-cols-2 gap-16 md:gap-20 items-center">

          <RevealBlock className="relative z-10">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-1 bg-[#007fd4]" />
              <span className="text-[#007fd4] text-[10px] font-black uppercase tracking-[0.3em]">Capabilities</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black mb-8 uppercase tracking-tighter leading-none">
              What We<br />Create
            </h2>
            <p className="text-gray-400 text-base md:text-lg mb-12 max-w-lg font-light leading-relaxed">
              From high-octane gaming montages to cinematic short films — we craft edits that dominate feeds, grow channels, and leave audiences wanting more.
            </p>

            <div className="space-y-4 relative">
              {/* Active glow indicator line */}
              <motion.div
                layout
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
                className="absolute left-0 w-1 bg-[#007fd4] rounded-full z-10 shadow-[0_0_15px_#007fd4]"
                style={{ top: `${activeService * 25}%`, height: '25%' }}
              />
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/5 rounded-full" />

              {services.map((s, i) => (
                <motion.div key={i}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.55, delay: i * 0.07, ease: STUDIO_EASE }}
                  onMouseEnter={() => setActiveService(i)}
                  onClick={() => setActiveService(i)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveService(i); } }}
                  className={`pl-8 pr-6 py-6 rounded-2xl cursor-pointer transition-all duration-300 flex items-start gap-6 group outline-none focus-visible:ring-1 focus-visible:ring-[#007fd4]
                    ${activeService === i
                      ? 'bg-gradient-to-r from-white/5 to-transparent'
                      : 'hover:bg-white/[0.02]'}`}>
                  <div className={`p-3 rounded-2xl transition-all duration-300 mt-1
                    ${activeService === i ? 'bg-[#007fd4] text-white shadow-[0_0_20px_rgba(0,127,212,0.5)] scale-110' : 'bg-white/5 text-gray-500 group-hover:bg-white/10 group-hover:text-gray-300'}`}>
                    {s.icon}
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-lg font-black uppercase tracking-wider transition-colors duration-300 
                      ${activeService === i ? 'text-white' : 'text-gray-500 group-hover:text-gray-300'}`}>{s.title}</h3>

                    <div className={`grid transition-all duration-400 ease-out overflow-hidden
                      ${activeService === i ? 'grid-rows-[1fr] opacity-100 mt-2' : 'grid-rows-[0fr] opacity-0 mt-0'}`}>
                      <p className="text-gray-400 text-sm md:text-base font-light leading-relaxed overflow-hidden">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </RevealBlock>

          {/* Right: Premium Cinematic Preview */}
          <RevealBlock delay={0.12} className="relative aspect-[4/3] md:aspect-[4/5] rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.8)] bg-zinc-950">
            <AnimatePresence mode="wait">
              <motion.div key={activeService}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.5, ease: STUDIO_EASE }}
                className="absolute inset-0">
                <Image
                  src={[
                    "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1200",
                    "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&q=80&w=1200",
                    "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?auto=format&fit=crop&q=80&w=1200",
                    "/images/what-we-create-motion-thumbnails.jpg",
                  ][activeService]}
                  alt={`${services[activeService].title} preview`}
                  fill
                  sizes="(max-width: 1280px) 100vw, 40vw"
                  className={`object-cover transition-opacity duration-500 ${activeService === 3 ? "opacity-90" : "mix-blend-luminosity opacity-55"}`}
                />

                {/* Vignettes & Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-transparent to-transparent opacity-90" />
                <div className="absolute inset-0 bg-gradient-to-tr from-[#007fd4]/20 to-transparent mix-blend-overlay" />

                <div className="absolute bottom-10 left-10 right-10">
                  <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, delay: 0.08, ease: STUDIO_EASE }}>
                    <p className="text-[10px] uppercase tracking-[0.35em] text-[#38bdf8] font-bold mb-2">{String(activeService + 1).padStart(2, '0')} · {services[activeService].title}</p>
                    <p className="text-2xl font-black text-white uppercase tracking-tight">{services[activeService].title}</p>
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
          </RevealBlock>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          FEATURED WORK
      ══════════════════════════════════════════════ */}
      <section className="py-24 md:py-32 relative z-10 overflow-hidden bg-black border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <RevealBlock>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-1 bg-white" />
              <span className="text-white text-[10px] font-black uppercase tracking-[0.3em]">The Vault</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-tighter text-white">
              Projects
            </h2>
          </RevealBlock>
          <RevealBlock delay={0.1}>
            <Link href="/projects" prefetch={false} className="group flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 px-6 py-3 rounded-full text-white transition-all text-xs uppercase tracking-widest font-black">
              View All Projects <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </RevealBlock>
        </div>

        <StaggerGrid stagger={0.1} className="max-w-[90rem] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
          {featuredProjects.length > 0 ? featuredProjects.map((project, i) => (
            <StaggerItem key={project.id} y={32} className={i % 2 === 1 ? 'md:mt-16' : ''}>
            <Link href={`/projects?project=${project.id}`} prefetch={false} className="block">
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ duration: 0.35, ease: STUDIO_EASE }}
                className="group relative bg-zinc-900 rounded-[1.5rem] overflow-hidden cursor-pointer block border border-white/10 hover:border-white/30 transition-colors shadow-2xl aspect-[16/10]">

                {project.thumbnailUrl ? (
                  <Image src={cleanUrl(project.thumbnailUrl)} alt={project.title} fill sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover opacity-60 group-hover:opacity-90 group-hover:scale-105 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-700 bg-zinc-950"><Film size={48} /></div>
                )}

                {/* Gradients */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/40 to-transparent opacity-90 group-hover:opacity-70 transition-opacity duration-500" />
                <div className="absolute inset-0 bg-gradient-to-br from-[#007fd4]/20 to-transparent opacity-0 group-hover:opacity-100 mix-blend-overlay transition-opacity duration-500" />

                {/* Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 scale-95 group-hover:scale-100">
                  <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.2)]">
                    <Play size={24} className="ml-1 fill-current" />
                  </div>
                </div>

                <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end">
                  <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                    <p className="text-[#007fd4] text-[10px] uppercase tracking-[0.3em] font-black mb-2 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-[#007fd4] rounded-full" />
                      {project.category}
                    </p>
                    <h3 className="text-2xl md:text-3xl lg:text-4xl font-black text-white uppercase tracking-tighter truncate leading-none mb-1 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-gray-400">
                      {project.title}
                    </h3>
                    {project.editor && (
                      <p className="text-gray-400 text-[10px] uppercase font-bold tracking-widest mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                        Cut by <span className="text-white">{project.editor.name}</span>
                      </p>
                    )}
                  </div>
                  <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transform -translate-x-4 group-hover:translate-x-0 transition-all duration-500 delay-100 shrink-0">
                    <ArrowUpRight size={18} />
                  </div>
                </div>
              </motion.div>
            </Link>
            </StaggerItem>
          )) : (
            <div className="col-span-2 text-center text-gray-500 py-20 border border-white/5 rounded-[1.5rem] bg-zinc-900/50">
              <Film size={40} className="mx-auto mb-4 opacity-50" />
              <p className="font-mono text-sm uppercase tracking-widest">No featured projects yet.</p>
            </div>
          )}
        </StaggerGrid>
      </section>

      {/* ══════════════════════════════════════════════
          STATS (HUD Style)
      ══════════════════════════════════════════════ */}
      <section className="py-20 relative z-10 bg-[#030303]">
        <div className="max-w-7xl mx-auto px-6">
          <StaggerGrid stagger={0.07} className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
            {stats.map((stat, i) => (
              <StaggerItem key={i} y={18}>
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.25 }}
                  className="bg-white/[0.02] border border-white/5 p-6 md:p-8 rounded-[1.5rem] text-center hover:bg-white/[0.04] hover:border-white/10 transition-colors">
                  <h4 className="text-3xl md:text-4xl lg:text-5xl font-black text-white mb-2 tracking-tighter tabular-nums">
                    <Counter to={stat.value.replace(/\D/g, '') || stat.value} suffix={stat.value.replace(/[\d]/g, '')} />
                  </h4>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-gray-400 font-bold">{stat.label}</p>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          FAQ (Turnaround, Formats & Pricing)
      ══════════════════════════════════════════════ */}
      <RevealBlock y={28}>
        <FaqSection />
      </RevealBlock>

      {/* ══════════════════════════════════════════════
          INITIATE CONTACT (Quick Project Brief)
      ══════════════════════════════════════════════ */}
      <RevealBlock y={28}>
        <InitiateContactSection siteConfig={siteConfig} />
      </RevealBlock>
    </div>
    </MotionConfig>
  );
}
