"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Home, Grid, Users, Clock, Mail, Settings, Link as LinkIcon, Briefcase, DollarSign, FolderKanban, FileText, BarChart3, Zap, Brain } from "lucide-react";

export default function AdminSidebar() {
  const pathname = usePathname();

  // Redesigned navLinks for Command Bridge — focused on KPI dashboard quick-links
  // and essential admin navigation matching the dark cinematic aesthetic
  const navLinks = [
    // Core Command Bridge
    { name: "Command Bridge", href: "/admin", icon: <Home size={18} /> },
    // Business Operations
    { name: "Project Vault", href: "/admin/projects", icon: <Grid size={18} /> },
    { name: "Clients", href: "/admin/clients", icon: <Users size={18} /> },
    // Studio Management
    { name: "Timeline", href: "/admin/timeline", icon: <Clock size={18} /> },
    { name: "URL Slugs", href: "/admin/slugs", icon: <LinkIcon size={18} /> },
    { name: "Site Settings", href: "/admin/settings", icon: <Settings size={18} /> },
    { name: "Finance", href: "/admin/finance", icon: <DollarSign size={18} /> },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 md:w-80 bg-black/90 backdrop-blur-xl border-r border-white/10 p-6 flex flex-col z-50 overflow-y-auto">
      <div className="mb-8 flex items-center gap-2 border-b border-white/10 pb-6">
        <div className="w-3 h-3 bg-brand-accent animate-pulse rounded-sm shadow-[0_0_10px_rgba(229,9,20,0.8)]"></div>
        <div>
          <h2 className="text-xl font-black tracking-tighter uppercase leading-none">COMMAND <span className="text-brand-accent">CENTER</span></h2>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest font-mono mt-1">Access Level: OVERRIDE</p>
        </div>
      </div>

      <nav className="space-y-1.5 flex-1">
        {navLinks.map((link) => {
          const isActive = pathname === link.href || (link.href !== "/admin" && pathname.startsWith(link.href));
          return (
            <Link
              key={link.name}
              href={link.href}
              className={`flex items-center gap-3.5 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-lg transition-all border group ${
                isActive
                  ? "bg-white/10 text-white border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                  : "text-gray-400 hover:text-white hover:bg-white/5 border-transparent hover:border-white/10"
              }`}
            >
              <span className={`${isActive ? "text-[#007fd4]" : "text-gray-400 group-hover:scale-105 transition-transform"}`}>
                {link.icon}
              </span>
              {link.name}
            </Link>
          );
        })}
      </nav>

      <div className="pt-6 border-t border-white/10 mt-6">
        <Link href="/" className="flex items-center gap-3 text-sm font-bold uppercase tracking-widest text-gray-500 hover:text-brand-accent transition-colors p-2">
          <LogOut size={16} /> Exit Matrix
        </Link>
      </div>
    </aside>
  );
}