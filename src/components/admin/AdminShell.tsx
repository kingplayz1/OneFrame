"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  History,
  Users,
  UserPlus,
  FolderKanban,
  ShoppingBag,
  CheckSquare,
  MessageSquare,
  Briefcase,
  Package,
  FileSpreadsheet,
  Receipt,
  Tag,
  Clapperboard,
  HardDrive,
  MessageSquareWarning,
  Star,
  UsersRound,
  ShieldCheck,
  Gauge,
  LayoutTemplate,
  FileText,
  BookOpen,
  Inbox,
  SearchCheck,
  Bell,
  Plug,
  Lock,
  Settings,
  Menu,
  X,
  Search,
  Plus,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  UserCircle2,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { CommandPalette, NavItemDef } from "./CommandPalette";

interface NavGroup {
  title: string;
  items: {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
      { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
      { label: "Activity Logs", href: "/admin/activity", icon: History },
      { label: "AI Assistant", href: "/admin/ai", icon: Sparkles },
    ],
  },
  {
    title: "Business Management",
    items: [
      { label: "Clients", href: "/admin/clients", icon: Users },
      { label: "Leads & CRM", href: "/admin/leads", icon: UserPlus },
      { label: "Projects", href: "/admin/projects", icon: FolderKanban },
      { label: "Orders & Bookings", href: "/admin/orders", icon: ShoppingBag },
      { label: "Tasks & Workflow", href: "/admin/tasks", icon: CheckSquare },
      { label: "Messages & Support", href: "/admin/messages", icon: MessageSquare },
    ],
  },
  {
    title: "Services & Sales",
    items: [
      { label: "Services", href: "/admin/services", icon: Briefcase },
      { label: "Packages & Pricing", href: "/admin/packages", icon: Package },
      { label: "Quotations", href: "/admin/quotations", icon: FileSpreadsheet },
      { label: "Invoices & Payments", href: "/admin/invoices", icon: Receipt },
      { label: "Finance & Expenses", href: "/admin/finance", icon: BarChart3 },
      { label: "Coupons & Discounts", href: "/admin/coupons", icon: Tag },
    ],
  },
  {
    title: "Creative Management",
    items: [
      { label: "Portfolio", href: "/admin/portfolio", icon: Clapperboard },
      { label: "Assets & Files", href: "/admin/media", icon: HardDrive },
      { label: "Revisions & Feedback", href: "/admin/revisions", icon: MessageSquareWarning },
      { label: "Reviews & Testimonials", href: "/admin/testimonials", icon: Star },
    ],
  },
  {
    title: "Team Management",
    items: [
      { label: "Team Members", href: "/admin/team", icon: UsersRound },
      { label: "Roles & Permissions", href: "/admin/roles", icon: ShieldCheck },
      { label: "Availability & Workload", href: "/admin/workload", icon: Gauge },
    ],
  },
  {
    title: "Website Management",
    items: [
      { label: "Website Builder", href: "/admin/builder", icon: LayoutTemplate },
      { label: "Pages & Content", href: "/admin/content", icon: FileText },
      { label: "Blog & Articles", href: "/admin/blog", icon: BookOpen },
      { label: "Contact Forms", href: "/admin/contacts", icon: Inbox },
      { label: "SEO Management", href: "/admin/seo", icon: SearchCheck },
    ],
  },
  {
    title: "System Settings",
    items: [
      { label: "Notifications", href: "/admin/notifications", icon: Bell },
      { label: "Integrations", href: "/admin/integrations", icon: Plug },
      { label: "Security", href: "/admin/security", icon: Lock },
      { label: "General Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export function AdminShell({
  children,
  userName = "Saif",
  userRoleLabel = "Owner",
  authMode = "preview",
}: {
  children: React.ReactNode;
  userName?: string;
  userRoleLabel?: string;
  authMode?: "discord" | "preview";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, updateState } = useAdminStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const [closedGroups, setClosedGroups] = useState<string[]>([]);

  const badgeCounts = useMemo<Record<string, number>>(() => {
    const unreadNotifs = state.notifications.filter((n) => !n.read).length;
    const pendingOrders = state.orders.filter((o) => o.status === "Pending").length;
    const newLeads = state.leads.filter((l) => l.status === "New").length;
    const openRevisions = state.revisions.filter(
      (r) => r.status === "Open" || r.status === "In Progress"
    ).length;
    return {
      "/admin/notifications": unreadNotifs,
      "/admin/orders": pendingOrders,
      "/admin/leads": newLeads,
      "/admin/revisions": openRevisions,
    };
  }, [state.notifications, state.orders, state.leads, state.revisions]);

  const unreadCount = badgeCounts["/admin/notifications"] ?? 0;

  const flatNav: NavItemDef[] = useMemo(
    () =>
      ADMIN_NAV_GROUPS.flatMap((g) =>
        g.items.map((item) => ({ label: item.label, href: item.href, group: g.title }))
      ),
    []
  );

  const currentNav = useMemo(() => {
    const exact = flatNav.find((i) => i.href === pathname);
    if (exact) return exact;
    const prefix = flatNav
      .filter((i) => i.href !== "/admin")
      .find((i) => pathname.startsWith(i.href));
    return prefix ?? { label: "Dashboard", href: "/admin", group: "Overview" };
  }, [flatNav, pathname]);

  const visibleGroups = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    if (!q) return ADMIN_NAV_GROUPS;
    return ADMIN_NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          i.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [navQuery]);

  const toggleGroup = (title: string) => {
    setClosedGroups((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeMenus = () => {
    setNotifOpen(false);
    setQuickOpen(false);
  };

  const quickActions = [
    { label: "New Project", href: "/admin/projects?new=1", icon: FolderKanban },
    { label: "Add Client", href: "/admin/clients?new=1", icon: Users },
    { label: "New Lead", href: "/admin/leads?new=1", icon: UserPlus },
    { label: "Create Order", href: "/admin/orders?new=1", icon: ShoppingBag },
    { label: "New Invoice", href: "/admin/invoices?new=1", icon: Receipt },
    { label: "New Quotation", href: "/admin/quotations?new=1", icon: FileSpreadsheet },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="h-14 px-3.5 border-b border-white/[0.065] flex items-center justify-between gap-2 shrink-0">
        <Link
          href="/admin"
          className={`flex items-center gap-2.5 min-w-0 ${collapsed ? "mx-auto" : ""}`}
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0ea5e9] to-[#0069b4] flex items-center justify-center text-white font-bold text-xs tracking-tight shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_14px_-4px_rgba(0,127,212,0.6)]">
            OF
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white tracking-tight truncate leading-tight">
                OneFrame Admin
              </div>
              <div className="text-[11px] text-zinc-500 truncate leading-tight mt-0.5">
                {userRoleLabel} workspace
              </div>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Inline sidebar filter when expanded */}
      {!collapsed && (
        <div className="px-3 pt-3 pb-1 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
              placeholder="Filter modules..."
              aria-label="Filter navigation modules"
              className="w-full h-8 pl-8 pr-7 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[12px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#007fd4]/70 focus:bg-white/[0.05] transition-colors"
            />
            {navQuery && (
              <button
                type="button"
                onClick={() => setNavQuery("")}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {visibleGroups.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-zinc-500">
            No modules match &ldquo;{navQuery}&rdquo;
          </div>
        ) : (
          visibleGroups.map((group) => {
            const hasActive = group.items.some((item) =>
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(item.href + "/")
            );
            const isClosed =
              !collapsed &&
              !navQuery.trim() &&
              !hasActive &&
              closedGroups.includes(group.title);

            return (
              <div key={group.title}>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    className="w-full px-2.5 mb-1 flex items-center justify-between text-[11px] font-medium text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                  >
                    <span className="truncate">{group.title}</span>
                    <ChevronDown
                      className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
                        isClosed ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </button>
                )}

                {!isClosed && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active =
                        item.href === "/admin"
                          ? pathname === "/admin"
                          : pathname === item.href || pathname.startsWith(item.href + "/");
                      const Icon = item.icon;
                      const count = badgeCounts[item.href] ?? 0;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          prefetch={false}
                          onClick={() => setMobileOpen(false)}
                          title={collapsed ? item.label : undefined}
                          className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] font-medium whitespace-nowrap transition-all duration-150 ${
                            active
                              ? "bg-[#007fd4]/14 text-white border border-[#007fd4]/30 shadow-[inset_0_1px_0_rgba(56,189,248,0.12)]"
                              : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.045] border border-transparent"
                          } ${collapsed ? "justify-center px-0" : ""}`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-colors ${
                              active
                                ? "text-[#38bdf8]"
                                : "text-zinc-500 group-hover:text-zinc-300"
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                          {!collapsed && count > 0 && (
                            <span
                              className={`ml-auto font-mono text-[11px] tabular-nums ${
                                active ? "text-[#38bdf8]" : "text-zinc-500"
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>

      {/* Footer links */}
      <div className="p-2.5 border-t border-white/[0.065] space-y-0.5 shrink-0 bg-white/[0.01]">
        <Link
          href="/portal"
          prefetch={false}
          onClick={() => setMobileOpen(false)}
          title="Client Portal"
          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.045] whitespace-nowrap transition-colors ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <UserCircle2 className="w-4 h-4 shrink-0 text-zinc-500" />
          {!collapsed && <span>Client Portal</span>}
        </Link>
        <Link
          href="/"
          prefetch={false}
          title="Back to Website"
          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.045] whitespace-nowrap transition-colors ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <ExternalLink className="w-4 h-4 shrink-0 text-zinc-500" />
          {!collapsed && <span>Live Website</span>}
        </Link>
        {authMode === "discord" && (
          <Link
            href="/api/auth/signout"
            prefetch={false}
            title="Sign Out"
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 whitespace-nowrap transition-colors ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="font-sans h-screen overflow-hidden bg-[#06080C] text-zinc-100 flex print:h-auto print:overflow-visible">
      {/* Subtle layered obsidian backdrop */}
      <div
        className="fixed inset-0 pointer-events-none z-0 print-hidden"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 65% 42% at 85% -12%, rgba(0,127,212,0.13), transparent 68%), radial-gradient(ellipse 45% 38% at 8% 105%, rgba(0,127,212,0.06), transparent 70%)",
        }}
      />

      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col h-full bg-[#090C12]/92 backdrop-blur-xl border-r border-white/[0.07] z-30 shrink-0 transition-[width] duration-200 print-hidden ${
          collapsed ? "w-[68px]" : "w-[258px]"
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print-hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full bg-[#090C12] border-r border-white/[0.1] z-10 flex flex-col">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden flex flex-col relative z-10 scroll-smooth print:h-auto print:overflow-visible">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 bg-[#06080C]/85 backdrop-blur-xl border-b border-white/[0.065] flex items-center justify-between gap-4 shrink-0 print-hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0 transition-colors"
              aria-label="Toggle sidebar"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0 truncate">
              <span className="text-zinc-500 hidden sm:inline whitespace-nowrap">
                {currentNav.group}
              </span>
              <span className="text-zinc-700 hidden sm:inline">/</span>
              <span className="text-white font-medium truncate whitespace-nowrap">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Search / Cmd+K */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="h-8 px-2.5 sm:px-3 rounded-lg bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/[0.14] text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all sm:min-w-[190px] justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Jump to...</span>
              </span>
              <kbd className="hidden md:inline font-mono text-[10px] text-zinc-500 border border-white/[0.09] bg-white/[0.02] rounded px-1.5 py-0.5 leading-none">
                ⌘K
              </kbd>
            </button>

            {/* Quick Create Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#007fd4] hover:bg-[#0b8ce3] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_12px_-4px_rgba(0,127,212,0.5)] transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={closeMenus} />
                  <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#0C1018]/98 backdrop-blur-xl border border-white/[0.12] shadow-2xl p-1.5 z-20 animate-admin-enter">
                    {quickActions.map((action) => {
                      const ActionIcon = action.icon;
                      return (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() => {
                            router.push(action.href);
                            setQuickOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-white/[0.06] hover:text-white cursor-pointer transition-colors"
                        >
                          <ActionIcon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span>{action.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setQuickOpen(false);
                }}
                aria-label="Notifications"
                className="relative h-8 w-8 rounded-lg bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer shrink-0 transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#007fd4] text-[10px] font-mono tabular-nums text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={closeMenus} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-[#0C1018]/98 backdrop-blur-xl border border-white/[0.12] shadow-2xl overflow-hidden z-20 animate-admin-enter">
                    <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between bg-white/[0.015]">
                      <span className="text-xs font-semibold text-white">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            notifications: prev.notifications.map((n) => ({
                              ...n,
                              read: true,
                            })),
                          }))
                        }
                        className="text-[11px] text-[#38bdf8] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.05]">
                      {state.notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            updateState((prev) => ({
                              ...prev,
                              notifications: prev.notifications.map((x) =>
                                x.id === n.id ? { ...x, read: true } : x
                              ),
                            }));
                            router.push(n.href);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-white/[0.045] cursor-pointer transition-colors ${
                            n.read ? "opacity-60" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-white truncate">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                            {n.detail}
                          </p>
                        </button>
                      ))}
                    </div>
                    <Link
                      href="/admin/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block text-center py-2.5 text-[11px] font-medium text-zinc-300 hover:text-white border-t border-white/[0.06] hover:bg-white/[0.03] transition-colors"
                    >
                      View all notifications
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Profile chip */}
            <Link
              href="/admin/settings"
              className="hidden sm:flex items-center gap-2 h-8 pl-1.5 pr-2.5 rounded-lg bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.08] shrink-0 transition-colors"
            >
              <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#0ea5e9]/30 to-[#007fd4]/20 border border-[#38bdf8]/25 text-[#38bdf8] text-[10px] font-semibold flex items-center justify-center">
                {userName.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-xs text-zinc-200 whitespace-nowrap">
                {userName}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main
          key={pathname}
          className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-7 animate-admin-enter"
        >
          {children}
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={flatNav} />
    </div>
  );
}
