"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, MapPin, Phone, Send, Camera, MessageCircle, Loader, Video } from "lucide-react";
import VerifiedEmailField, { type EmailVerifyState } from "@/components/VerifiedEmailField";

const fadeUp: any = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
};

type Config = {
  address?: string | null;
  contactEmail?: string | null;
  phone?: string | null;
  discordUrl?: string | null;
  discordLabel?: string | null;
  instagramUrl?: string | null;
  instagramLabel?: string | null;
  youtubeUrl?: string | null;
  youtubeLabel?: string | null;
};

const VALID_SERVICE_IDS = new Set([
  "gaming",
  "cinematic",
  "shorts",
  "highlights",
  "color-vfx",
  "motion",
  "branding",
  "streamer-pack",
  "retainer",
  "other",
]);

export default function ContactClient({
  config,
  initialService,
  initialBundle,
}: {
  config: Config;
  initialService?: string;
  initialBundle?: string;
}) {
  const safeService =
    initialService && VALID_SERVICE_IDS.has(initialService.toLowerCase())
      ? initialService.toLowerCase()
      : "gaming";
  const safeBundle = initialBundle ? initialBundle.trim().slice(0, 40) : "";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    service: safeService,
    budget: "standard",
    details: safeBundle ? `Interested in the ${safeBundle} Shorts & Reels bundle.\n\n` : "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [emailVerify, setEmailVerify] = useState<EmailVerifyState>({
    checking: false,
    checkedEmail: "",
    valid: null,
  });
  const [verifyResetKey, setVerifyResetKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.details) {
      setError("Please fill out all required fields.");
      return;
    }
    if (
      emailVerify.checkedEmail === formData.email.trim().toLowerCase() &&
      emailVerify.valid === false
    ) {
      setError(emailVerify.message || "Please fix your email address before submitting.");
      return;
    }
    setLoading(true);
    setError("");
    
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          service: formData.service,
          budget: formData.budget,
          details: formData.details,
        })
      });
      
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to send transmission");
      setSuccess(true);
      setFormData({ name: "", email: "", service: "gaming", budget: "standard", details: "" });
      setVerifyResetKey((k) => k + 1);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Build contact items dynamically from config
  const contactItems = [
    config.address && {
      icon: <MapPin className="text-[#007fd4]" size={20} />,
      title: "Location",
      content: <p className="text-gray-400 font-light whitespace-pre-line">{config.address}</p>,
    },
    config.contactEmail && {
      icon: <Mail className="text-[#007fd4]" size={20} />,
      title: "Email",
      content: <a href={`mailto:${config.contactEmail}`} className="text-gray-400 font-light hover:text-[#007fd4] transition-colors">{config.contactEmail}</a>,
    },
    config.phone && {
      icon: <Phone className="text-[#007fd4]" size={20} />,
      title: "Phone / WhatsApp",
      content: <a href={`tel:${config.phone}`} className="text-gray-400 font-light hover:text-[#007fd4] transition-colors">{config.phone}</a>,
    },
    config.discordUrl && {
      icon: <MessageCircle className="text-[#007fd4]" size={20} />,
      title: "Discord",
      content: <a href={config.discordUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 font-light hover:text-[#007fd4] transition-colors">{config.discordLabel || "Join our Server"}</a>,
    },
    config.instagramUrl && {
      icon: <Camera className="text-[#007fd4]" size={20} />,
      title: "Instagram",
      content: <a href={config.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 font-light hover:text-[#007fd4] transition-colors">{config.instagramLabel || config.instagramUrl}</a>,
    },
    config.youtubeUrl && {
      icon: <Video className="text-[#007fd4]" size={20} />,
      title: "YouTube",
      content: <a href={config.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 font-light hover:text-[#007fd4] transition-colors">{config.youtubeLabel || config.youtubeUrl}</a>,
    },
  ].filter(Boolean) as { icon: React.ReactNode; title: string; content: React.ReactNode }[];

  return (
    <div className="min-h-screen bg-[#030303] text-white pt-32 pb-24 px-4 relative overflow-hidden">
      
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-[#007fd4]/5 blur-[150px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-1/2 h-full bg-purple-900/5 blur-[150px] rounded-full pointer-events-none"></div>

      <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16">
        
        {/* Left Side: Info */}
        <motion.div initial={false} animate="visible" variants={fadeUp}>
          <div className="w-12 h-1 bg-[#007fd4] mb-6"></div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 uppercase tracking-tighter text-white drop-shadow-2xl">
            Initiate <br /> <span className="text-[#007fd4]">Transmission</span>
          </h1>
          <p className="text-xl text-gray-400 font-light leading-relaxed mb-12 max-w-lg">
            Ready to push your project through our editing pipeline? Secure a slot and let&apos;s build something legendary.
          </p>

          {contactItems.length > 0 ? (
            <div className="space-y-8">
              {contactItems.map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-white font-bold uppercase tracking-wider mb-1">{item.title}</h3>
                    {item.content}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 text-center text-gray-500">
              <p className="text-xs font-mono uppercase tracking-widest">Contact info not configured.</p>
              <p className="text-xs mt-1">Admin can set this in <span className="text-[#007fd4]">Admin → Site Settings</span>.</p>
            </div>
          )}
        </motion.div>

        {/* Right Side: Form */}
        <motion.div initial={false} animate="visible" variants={fadeUp} className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl p-8 md:p-12 shadow-2xl">
          {success ? (
            <div className="text-center space-y-4 py-10">
              <div className="w-16 h-16 bg-[#007fd4]/20 text-[#007fd4] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#007fd4]/50">
                <Send size={30} className="translate-x-0.5" />
              </div>
              <h3 className="text-2xl font-black uppercase tracking-tighter text-white">Transmission Sent</h3>
              <p className="text-gray-400 font-light">Your project details have been successfully transmitted to our team. We&apos;ll be in touch shortly.</p>
              <button onClick={() => setSuccess(false)} className="mt-6 text-[#007fd4] font-bold uppercase tracking-widest text-sm hover:text-white transition-colors">
                Send Another
              </button>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-gray-400 font-semibold">Your Name *</label>
                  <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#007fd4] transition-colors" placeholder="John Doe" />
                </div>
                <VerifiedEmailField
                  id="contact-page-email"
                  label="Your Email *"
                  labelClassName="text-xs uppercase tracking-widest text-gray-400 font-semibold"
                  inputClassName="w-full bg-black/50 border border-white/10 rounded-xl px-5 pr-11 py-4 text-white focus:outline-none focus:border-[#007fd4] transition-colors"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={(val) => setFormData({ ...formData, email: val })}
                  onStatusChange={setEmailVerify}
                  resetSignal={verifyResetKey}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-gray-400 font-semibold">Service Required</label>
                <select value={formData.service} onChange={(e) => setFormData({...formData, service: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#007fd4] transition-colors appearance-none cursor-pointer">
                  <option value="gaming">YouTube / Gaming Edit</option>
                  <option value="shorts">Shorts, Reels &amp; TikToks</option>
                  <option value="cinematic">Cinematic &amp; Brand Edit</option>
                  <option value="highlights">Stream Highlights</option>
                  <option value="color-vfx">Color Grading &amp; Look Dev</option>
                  <option value="motion">VFX, Compositing &amp; Motion</option>
                  <option value="branding">Thumbnails, Logos &amp; Graphics</option>
                  <option value="streamer-pack">Banners &amp; Streamer Pack</option>
                  <option value="retainer">Monthly Retainer</option>
                  <option value="other">Other / Consultation</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-gray-400 font-semibold">Budget Range</label>
                <select value={formData.budget} onChange={(e) => setFormData({...formData, budget: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#007fd4] transition-colors appearance-none cursor-pointer">
                  <option value="basic">Basic (Under ₹5,000)</option>
                  <option value="standard">Standard (₹5,000 – ₹15,000)</option>
                  <option value="premium">Premium (₹15,000 – ₹50,000)</option>
                  <option value="enterprise">Enterprise (₹50,000+)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-gray-400 font-semibold">Project Details *</label>
                <textarea required value={formData.details} onChange={(e) => setFormData({...formData, details: e.target.value})} rows={5} className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#007fd4] transition-colors resize-none" placeholder="Describe your project, game/content type, timeline, and any references..."></textarea>
              </div>

              {error && <div className="text-red-400 text-sm font-mono">{error}</div>}

              <button type="submit" disabled={loading} className="w-full group bg-[#007fd4] text-white hover:bg-[#008cf2] font-black uppercase tracking-widest py-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-50">
                {loading ? (
                  <><Loader className="animate-spin" size={18} /> Transmitting...</>
                ) : (
                  <>Send Project Brief <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /></>
                )}
              </button>
            </form>
          )}
        </motion.div>

      </div>
    </div>
  );
}
