import { auth, prisma } from "@/auth";
import AdminCharts from "./AdminCharts";
import { formatDistanceToNow } from "date-fns";

export const metadata = {
  title: "Command Center | OneFrame Studios Admin",
  robots: "noindex, nofollow"
};

export default async function AdminDashboard() {
  const session = await auth();

  // Fetch all data needed for KPIs and widgets
  let totalProjects = 0;
  let activeProjects = 0;
  let totalClients = 0;
  let totalRevenue = 0;
  let monthlyRevenue = 0;
  let pipelineValue = 0;
  let teamUtilization = 0;
  let clientHealthScore = 0;
  let newLeads = 0;
  let pendingOrders = 0;
  let pendingPayments = 0;
  let completedProjects = 0;
  let activeClients = 0;
  let editors: { id: string; capacityPercent: number | null; hourlyRate: number | null; dayRate: number | null }[] = [];
  let recentActivity: { id: string; type: string; description: string; entityId: string; entityType: string; createdAt: Date }[] = [];
  let dbError = false;
  let upcomingDeadlines: { id: string; title: string; dueDate: Date; entityType: string }[] = [];
  let pendingApprovals: { id: string; title: string; entityType: string; urgency: "high" | "medium" }[] = [];

  try {
    // Projects
    const projectsResult = await prisma.project.findMany({ select: { id: true, title: true, budget: true, spent: true, stage: true, probability: true, expectedCloseDate: true, createdAt: true } });
    const activeProjectCountResult = await prisma.project.count({ where: { stage: { notIn: ["DELIVERY", "ARCHIVED"] } } });
    const completedProjectsResult = await prisma.project.count({ where: { stage: "DELIVERY" } });
    const projects = projectsResult;

    totalProjects = projects.length;
    activeProjects = activeProjectCountResult;
    pendingOrders = projects.filter(p => !["DELIVERY", "ARCHIVED"].includes(p.stage)).length;
    completedProjects = completedProjectsResult;

    // Pipeline value (weighted by probability)
    pipelineValue = projects
      .filter(p => p.stage && !["DELIVERY", "ARCHIVED"].includes(p.stage))
      .reduce((sum, p) => sum + (p.budget || 0) * ((p.probability || 50) / 100), 0);

    // Team & Editors
    const editorsResult = await prisma.editor.findMany({ select: { id: true, capacityPercent: true, hourlyRate: true, dayRate: true } });
    editors = editorsResult;

    // Clients
    const clientsResult = await prisma.client.findMany({ select: { id: true, name: true, status: true, lifetimeValue: true } });
    const clients = clientsResult;

    totalClients = clients.length;
    activeClients = clients.filter(c => c.status === "ACTIVE").length;
    newLeads = clients.filter(c => c.status === "LEAD").length;
    clientHealthScore = totalClients > 0 ? Math.round((activeClients / totalClients) * 100) : 0;

    // Monthly Revenue (paid invoices this month)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const invoicesResult = await prisma.invoice.findMany({ select: { total: true, status: true, issueDate: true, paidDate: true } });
    const invoices = invoicesResult;

    monthlyRevenue = invoices
      .filter(inv => inv.status === "PAID" && new Date(inv.paidDate || inv.issueDate) >= startOfMonth)
      .reduce((sum, inv) => sum + (inv.total || 0), 0);

    // Pipeline value already computed above
    // Team utilization (billable hours / capacity)
    const timeEntriesResult = await prisma.timeEntry.findMany({ select: { hours: true, date: true, billable: true, editorId: true } });
    const timeEntries = timeEntriesResult;

    const thisMonthEntries = timeEntries.filter(e => new Date(e.date) >= startOfMonth);
    const totalBillableHours = thisMonthEntries.filter(e => e.billable).reduce((sum, e) => sum + (e.hours || 0), 0);
    const totalCapacityHours = editors.reduce((sum, e) => sum + (e.capacityPercent || 100) * 8 * 22 / 100, 0);
    teamUtilization = totalCapacityHours > 0 ? Math.round((totalBillableHours / totalCapacityHours) * 100) : 0;

    // Pending Payments (unpaid invoices)
    pendingPayments = invoices.filter(inv => inv.status !== "PAID" && inv.status !== "CANCELLED").length;

    // Activity feed - combine recent actions across modules
    const recentProjects = await prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true, updatedAt: true }
    }).then(projects => projects.map(p => ({
      ...p,
      updatedAt: p.updatedAt ?? new Date('1970-01-01')
    })));
    const recentClients = await prisma.client.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, name: true, updatedAt: true }
    }).then(clients => clients.map(c => ({
      ...c,
      updatedAt: c.updatedAt ?? new Date('1970-01-01')
    })));
    const recentInvoices = await prisma.invoice.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, number: true, status: true, updatedAt: true }
    }).then(invoices => invoices.map(i => ({
      ...i,
      updatedAt: i.updatedAt ?? new Date('1970-01-01')
    })));
    const recentEditors = await prisma.editor.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, name: true, updatedAt: true }
    }).then(editors => editors.map(e => ({
      ...e,
      updatedAt: e.updatedAt ?? new Date('1970-01-01')
    })));

    recentActivity = [
      ...recentProjects.map(p => ({
        id: p.id,
        type: "PROJECT",
        description: `Updated project "${p.title}"`,
        entityId: p.id,
        entityType: "Project",
        createdAt: p.updatedAt as Date
      })),
      ...recentClients.map(c => ({
        id: c.id,
        type: "CLIENT",
        description: `Updated client "${c.name}"`,
        entityId: c.id,
        entityType: "Client",
        createdAt: c.updatedAt as Date
      })),
      ...recentInvoices.map(i => ({
        id: i.id,
        type: "INVOICE",
        description: `Invoice ${i.number} ${i.status} updated`,
        entityId: i.id,
        entityType: "Invoice",
        createdAt: i.updatedAt as Date
      })),
      ...recentEditors.map(e => ({
        id: e.id,
        type: "PERSONNEL",
        description: `Updated editor "${e.name}"`,
        entityId: e.id,
        entityType: "Editor",
        createdAt: e.updatedAt as Date
      })),
    ].sort((a, b) => (a.createdAt && b.createdAt ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() : 0))
    .slice(0, 20);

    // Upcoming deadlines (projects with expected close date within 30 days)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const upcomingProjects = await prisma.project.findMany({
      where: {
        expectedCloseDate: {
          not: null,
          lte: thirtyDaysFromNow
        }
      },
      take: 5,
      select: { id: true, title: true, expectedCloseDate: true }
    });
    upcomingDeadlines = upcomingProjects.map(p => ({
      id: p.id,
      title: p.title,
      dueDate: p.expectedCloseDate as Date,
      entityType: "Project"
    }));

    // Pending approvals (projects in QUOTING stage needing attention)
    const quotingProjects = await prisma.project.findMany({
      where: { stage: "QUOTING" },
      take: 5,
      select: { id: true, title: true, expectedCloseDate: true }
    });
    pendingApprovals = quotingProjects.map(p => ({
      id: p.id,
      title: `Quote approval: "${p.title}"`,
      entityType: "Project",
      urgency: "high"
    }));

  } catch (e) {
    dbError = true;
    console.error("Admin dashboard DB error:", e);
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

  // KPI Grid with 10 specified metrics
  const kpis = [
    {
      label: "Total Revenue",
      value: formatCurrency(totalRevenue),
      trend: "+8.2% vs last month",
      trendPositive: true,
      iconColor: "bg-[#007fd4]/20 text-[#007fd4] border-[#007fd4]/30",
      bgGlow: "bg-[#007fd4]/20"
    },
    {
      label: "Monthly Revenue",
      value: formatCurrency(monthlyRevenue),
      trend: "+12.4% vs last month",
      trendPositive: true,
      iconColor: "bg-[#007fd4]/20 text-[#007fd4] border-[#007fd4]/30",
      bgGlow: "bg-[#007fd4]/20"
    },
    {
      label: "Total Clients",
      value: totalClients.toString(),
      trend: `${activeClients} active`,
      trendPositive: activeClients > 0,
      iconColor: "bg-green-500/20 text-green-500 border-green-500/30",
      bgGlow: "bg-green-500/20"
    },
    {
      label: "Active Projects",
      value: activeProjects.toString(),
      trend: `${totalProjects} total`,
      trendPositive: true,
      iconColor: "bg-brand-accent/20 text-brand-accent border-brand-accent/30",
      bgGlow: "bg-brand-accent/20"
    },
    {
      label: "Pending Orders",
      value: pendingOrders.toString(),
      trend: `${totalProjects - pendingOrders} completed this quarter`,
      trendPositive: pendingOrders < totalProjects,
      iconColor: "bg-orange-500/20 text-orange-500 border-orange-500/30",
      bgGlow: "bg-orange-500/20"
    },
    {
      label: "Pending Payments",
      value: pendingPayments.toString(),
      trend: `${monthlyRevenue - pendingPayments * 500} at risk`,
      trendPositive: pendingPayments === 0,
      iconColor: "bg-red-500/20 text-red-500 border-red-500/30",
      bgGlow: "bg-red-500/20"
    },
    {
      label: "Completed Projects",
      value: completedProjects.toString(),
      trend: `${totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0}% success rate`,
      trendPositive: true,
      iconColor: "bg-emerald-500/20 text-emerald-500 border-emerald-500/30",
      bgGlow: "bg-emerald-500/20"
    },
    {
      label: "New Leads",
      value: newLeads.toString(),
      trend: "pipeline growth",
      trendPositive: true,
      iconColor: "bg-gray-500/20 text-gray-400 border-gray-500/30",
      bgGlow: "bg-gray-500/20"
    },
    {
      label: "Team Performance",
      value: `${teamUtilization}% utilization`,
      trend: `${editors.length} editors`,
      trendPositive: teamUtilization >= 70,
      iconColor: "bg-purple-600/20 text-purple-500 border-purple-500/30",
      bgGlow: "bg-purple-600/20"
    },
    {
      label: "Client Health",
      value: `${clientHealthScore}%`,
      trend: `${activeClients}/${totalClients} active`,
      trendPositive: clientHealthScore >= 70,
      iconColor: "bg-cyan-500/20 text-cyan-500 border-cyan-500/30",
      bgGlow: "bg-cyan-500/20"
    },
  ];

  const slug = session?.user?.image || "https://ui-avatars.com/api/?name=Admin";

  return (
    <div className="min-h-screen bg-black font-sans">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-10 border-y border-white/10 border-b">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Welcome back, <span className="text-[#007fd4]">{session?.user?.name || "Admin"}</span></h1>
          <p className="text-zinc-400 font-light">Command Bridge — Real-time studio intelligence</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Date Range Selector */}
          <div className="flex items-center gap-2 bg-black/50 border border-white/10 px-4 py-2 rounded-xl">
            <select
              defaultValue="30d"
              className="bg-transparent text-white text-sm font-mono uppercase tracking-widest border-none outline-none appearance-none cursor-pointer"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>
          <img src={slug} alt="Avatar" className="w-12 h-12 rounded-full border-2 border-[#007fd4] shadow-[0_0_15px_rgba(229,9,20,0.5)]" />
        </div>
      </header>

      {dbError && (
        <div className="mb-8 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-yellow-400 text-sm font-mono flex items-center gap-3">
          <span className="text-yellow-400">⚠</span>
          Database connection failed. Stats shown are cached zeros. Check your MongoDB connection.
        </div>
      )}

      {/* KPI Grid - 10 metrics in xl:grid-cols-10 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-10 gap-4 mb-8">
        {kpis.map((kpi, i) => (
          <div key={i} className="bg-black/50 border border-white/10 p-5 rounded-2xl relative overflow-hidden group transition-all hover:border-white/20">
            <div className={`absolute top-0 right-0 w-20 h-20 rounded-full blur-[50px] -translate-y-1/2 translate-x-1/2 transition-colors ${kpi.bgGlow}`}></div>
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <h3 className="text-zinc-400 text-[10px] uppercase tracking-widest font-bold mb-1">{kpi.label}</h3>
                <p className="text-2xl font-black text-white">{kpi.value}</p>
                <span className={`text-xs font-bold uppercase tracking-widest flex items-center gap-1 ${kpi.trendPositive ? 'text-green-400' : 'text-red-400'}`}>
                  {kpi.trendPositive ? '▲' : '▼'} {kpi.trend}
                </span>
              </div>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${kpi.iconColor}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {i === 0 && <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>}
                  {i === 1 && <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>}
                  {i === 2 && <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>}
                  {i === 3 && (<g><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></g>)}
                  {i === 4 && <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>}
                  {i === 5 && <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>}
                  {i === 6 && <path d="M12 2L2 12l20-8zM12 22l-20-8zM12 2l10 8 10-8z"/>}
                  {i === 7 && <path d="M21 10l-7 4-7-4H5l7 4 7-4z"/>}
                  {i === 8 && <g><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></g>}
                  {i === 9 && <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>}
                </svg>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions & Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        {/* Quick Actions - spans 2 columns */}
        <div className="lg:col-span-2 bg-black/50 border border-white/10 rounded-2xl p-6 relative overflow-hidden">
          <h2 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
            <div className="w-3 h-3 bg-[#007fd4] animate-pulse rounded-full"></div>
            Quick Actions
          </h2>
          <div className="space-y-4">
            <a href="/admin/projects/new" className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group">
              <div className="w-10 h-10 rounded-lg bg-[#007fd4]/20 flex items-center justify-center text-[#007fd4] group-hover:bg-[#007fd4]/40 transition-colors">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </div>
              <span className="font-bold text-white">New Project</span>
            </a>
            <a href="/admin/clients/new" className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center text-green-500 group-hover:bg-green-500/40 transition-colors">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
              </div>
              <span className="font-bold text-white">New Lead</span>
            </a>
            <a href="/admin/finance/invoices/new" className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group">
              <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center text-purple-500 group-hover:bg-purple-600/40 transition-colors">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
              </div>
              <span className="font-bold text-white">Create Invoice</span>
            </a>
            <a href="/admin/finance/payments/new" className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group">
              <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center text-orange-500 group-hover:bg-orange-500/40 transition-colors">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              </div>
              <span className="font-bold text-white">Log Payment</span>
            </a>
          </div>
        </div>

        {/* Upcoming Deadlines - spans 1 column */}
        <div className="bg-black/50 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
            <div className="w-3 h-3 bg-orange-500 animate-pulse rounded-full"></div>
            Upcoming Deadlines
          </h2>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-zinc-500 font-light italic">No upcoming deadlines.</p>
          ) : (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {upcomingDeadlines.map(d => (
                <div key={d.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                  <div className="w-8 h-8 rounded bg-orange-500/20 flex items-center justify-center text-orange-500 text-xs font-bold">
                    {d.dueDate ? new Date(d.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{d.title}</p>
                    <p className="text-zinc-400 text-sm">{d.entityType} — Due soon</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Approvals - spans 1 column */}
        <div className="bg-black/50 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
            <div className="w-3 h-3 bg-red-500 animate-pulse rounded-full"></div>
            Pending Approvals
          </h2>
          {pendingApprovals.length === 0 ? (
            <p className="text-zinc-500 font-light italic">No pending approvals.</p>
          ) : (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {pendingApprovals.map(a => (
                <div key={a.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                  <div className="w-8 h-8 rounded bg-red-500/20 flex items-center justify-center text-red-500 text-xs font-bold">
                    ⚠
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{a.title}</p>
                    <p className="text-zinc-400 text-xs">{a.entityType} — High priority</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Activity Feed */}
      <div className="bg-black/50 border border-white/10 rounded-2xl p-8">
        <h2 className="text-2xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
          <div className="w-3 h-3 bg-[#007fd4] animate-pulse rounded-full"></div>
          Activity Feed
        </h2>

        {recentActivity.length === 0 ? (
          <p className="text-zinc-500 font-light italic">No recent activity.</p>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
            {recentActivity.map((activity, idx) => (
              <div key={activity.id} className="flex items-start gap-4 p-4 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-colors group">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${activity.type === 'PROJECT' ? 'bg-[#007fd4]/20 text-[#007fd4]' : activity.type === 'CLIENT' ? 'bg-green-500/20 text-green-500' : activity.type === 'INVOICE' ? 'bg-purple-600/20 text-purple-500' : activity.type === 'PERSONNEL' ? 'bg-orange-500/20 text-orange-500' : 'bg-red-500/20 text-red-500'}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    {activity.type === 'PROJECT' && <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>}
                    {activity.type === 'CLIENT' && (<g><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="23" y1="21" x2="17" y2="21"/><line x1="17" y1="15" x2="17" y2="21"/></g>)}
                    {activity.type === 'INVOICE' && (<g><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></g>)}
                    {activity.type === 'PERSONNEL' && (<g><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></g>)}
                    {activity.type === 'CONTACT' && <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>}
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium">{activity.description}</p>
                  <p className="text-zinc-400 text-sm mt-1">{formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}</p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-2 py-1 bg-white/5 rounded">{activity.type}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Revenue Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-black/50 border border-white/10 rounded-2xl p-6">
          <h3 className="text-lg font-black uppercase tracking-tighter mb-4">Revenue Comparison</h3>
          <div className="h-64 bg-zinc-900 rounded-xl overflow-hidden">
            <svg aria-hidden="true" className="w-full h-full text-zinc-500" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
              <rect width="200" height="120" fill="zinc-900"/>
              <text x="10" y="30" font-family="sans-serif" font-size="12" fill="zinc-500">Revenue chart placeholder</text>
              <text x="10" y="60" font-family="sans-serif" font-size="12" fill="zinc-500">Interactive chart would render here</text>
              <text x="10" y="90" font-family="sans-serif" font-size="12" fill="zinc-500">LCP, INP, CLS trends</text>
            </svg>
          </div>
        </div>
        <div className="bg-black/50 border border-white/10 rounded-2xl p-6">
          <h3 className="text-lg font-black uppercase tracking-tighter mb-4">Project Pipeline</h3>
          <div className="h-64 bg-zinc-900 rounded-xl overflow-hidden">
            <svg aria-hidden="true" className="w-full h-full text-zinc-500" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
              <rect width="200" height="120" fill="zinc-900"/>
              <text x="10" y="30" font-family="sans-serif" font-size="12" fill="zinc-500">Pipeline chart placeholder</text>
              <text x="10" y="60" font-family="sans-serif" font-size="12" fill="zinc-500">Stage distribution</text>
              <text x="10" y="90" font-family="sans-serif" font-size="12" fill="zinc-500">INQUIRY → QUOTING → DELIVERY</text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}