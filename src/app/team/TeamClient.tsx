"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";

type TeamMember = {
  id: string;
  name: string;
  slug: string;
  role: string;
  bio: string | null;
  imageUrl: string | null;
  coverImageUrl: string | null;
  location: string | null;
  specialties: string[];
  software: string[];
  yearsExp: number | null;
  projectCount: number | null;
};

interface TeamClientProps {
  team: TeamMember[];
}

const fadeUp: any = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
};

const staggerContainer: any = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

export default function TeamClient({ team }: TeamClientProps) {
  return (
    <div className="min-h-screen bg-[#030303] text-foreground pt-32 pb-24 px-4 relative overflow-hidden">

      {/* Background Elements */}
      <div className="absolute top-1/4 -left-64 w-96 h-96 bg-brand-accent/10 blur-[150px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-64 w-96 h-96 bg-purple-600/10 blur-[150px] rounded-full pointer-events-none"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div initial="hidden" animate="visible" variants={fadeUp} className="mb-20 text-center max-w-4xl mx-auto">
          <div className="w-12 h-1 bg-brand-accent mx-auto mb-6"></div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 uppercase tracking-tighter text-white drop-shadow-2xl">The Roster</h1>
          <p className="text-xl text-gray-400 font-light leading-relaxed">
            Elite editors, color scientists, and VFX artists crafting cinematic visual experiences.
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer} initial="hidden" animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {team.map((member, index) => (
            <motion.div
              key={member.id}
              variants={fadeUp}
              className="bg-black/50 backdrop-blur-sm border border-white/5 rounded-2xl overflow-hidden group hover:bg-white/5 hover:border-brand-accent/30 transition-all duration-500"
            >
              <Link href={`/team/${member.slug}`} className="block">
                <div className="relative aspect-[4/5] overflow-hidden">
                  {member.coverImageUrl ? (
                    <Image
                      src={member.coverImageUrl}
                      alt={`${member.name} - ${member.role}`}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-brand-accent/20 to-purple-600/20 flex items-center justify-center">
                      <span className="text-6xl font-black text-brand-accent/50">{member.name.charAt(0)}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="absolute bottom-0 left-0 right-0 p-6 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <h3 className="text-xl font-black text-white uppercase tracking-wide mb-1">{member.name}</h3>
                    <p className="text-brand-accent text-sm font-medium">{member.role}</p>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex flex-wrap gap-2 mb-3">
                    {member.specialties?.slice(0, 3).map((spec: string, i: number) => (
                      <span key={i} className="px-2 py-1 text-xs font-medium text-brand-accent bg-brand-accent/10 border border-brand-accent/20 rounded-full">
                        {spec}
                      </span>
                    ))}
                  </div>
                  {member.location && (
                    <p className="text-gray-500 text-sm flex items-center gap-1">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                      {member.location}
                    </p>
                  )}
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>

        {team.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-400 font-light text-xl">No team members found.</p>
          </div>
        )}

        {/* Structured data for Team Page */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            "name": "OneFrame Studios Team",
            "description": "Elite video editors, color scientists, and VFX artists",
            "numberOfItems": team.length,
            "itemListElement": team.map((member, index) => ({
              "@type": "ListItem",
              "position": index + 1,
              "item": {
                "@type": "Person",
                "name": member.name,
                "jobTitle": member.role,
                "description": member.bio,
                "image": member.imageUrl,
                "url": `https://oneframestudios.com/team/${member.slug}`,
                "knowsAbout": member.specialties,
                "worksFor": {
                  "@type": "Organization",
                  "name": "OneFrame Studios"
                }
              }
            }))
          }) }}
        />
      </div>
    </div>
  );
}