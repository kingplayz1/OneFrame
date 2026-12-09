"use client";

import { motion } from "framer-motion";
import { Users, Briefcase, Mail, UserPlus, TrendingUp, BarChart3, Globe, Target, Clock, DollarSign } from "lucide-react";

interface AnalyticsAdminClientProps {
  initialStats: {
    projects: number;
    contacts: number;
    editors: number;
    clients: number;
  };
}

export default function AnalyticsAdminClient({ initialStats }: AnalyticsAdminClientProps) {
  const stats = [
    {
      label: "Total Projects",
      value: initialStats.projects,
      icon: Briefcase,
      color: "text-brand-accent",
      bg: "bg-brand-accent/20",
      trend: "+12%",
      trendColor: "text-green-400",
    },
    {
      label: "Active Clients",
      value: initialStats.clients,
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/20",
      trend: "+8%",
      trendColor: "text-green-400",
    },
    {
      label: "Team Members",
      value: initialStats.editors,
      icon: UserPlus,
      color: "text-purple-400",
      bg: "bg-purple-500/20",
      trend: "0%",
      trendColor: "text-zinc-400",
    },
    {
      label: "Incoming Leads",
      value: initialStats.contacts,
      icon: Mail,
      color: "text-yellow-400",
      bg: "bg-yellow-500/20",
      trend: "+23%",
      trendColor: "text-green-400",
    },
  ];

  const charts = [
    { title: "Traffic Overview", icon: Globe, description: "Page views & unique visitors" },
    { title: "Conversion Funnel", icon: Target, description: "Contact → Lead → Client" },
    { title: "Project Performance", icon: Briefcase, description: "Views, engagement, completion" },
    { title: "Revenue Analytics", icon: DollarSign, description: "Invoiced vs collected" },
    { title: "Team Utilization", icon: Users, description: "Capacity & billable hours" },
    { title: "Core Web Vitals", icon: Clock, description: "LCP, INP, CLS scores" },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black uppercase tracking-tighter">Analytics</h1>
        <p className="text-zinc-400 font-light mt-1">Studio performance metrics — Traffic, conversions, revenue & vitals</p>
      </header>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-black/50 border border-white/10 rounded-2xl p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">{stat.label}</p>
                <p className="text-4xl font-black">{stat.value}</p>
                <p className={`${stat.trendColor} text-sm font-bold mt-2`}>{stat.trend} vs last month</p>
              </div>
              <div className={`${stat.bg} ${stat.color} p-4 rounded-xl`}>
                <stat.icon size={28} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {charts.map((chart, i) => (
          <motion.div
            key={chart.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-black/50 border border-white/10 rounded-2xl p-8 h-80 flex flex-col"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-white/5 p-3 rounded-xl">
                <chart.icon className="text-brand-accent" size={24} />
              </div>
              <div>
                <h3 className="font-black uppercase tracking-tighter text-lg">{chart.title}</h3>
                <p className="text-zinc-500 text-sm">{chart.description}</p>
              </div>
            </div>
            <div className="flex-1 bg-black/30 rounded-xl border border-white/5 flex items-center justify-center">
              <div className="text-center p-8">
                <BarChart3 className="text-zinc-600 mx-auto mb-4" size={48} />
                <p className="text-zinc-500 font-light">Chart integration pending</p>
                <p className="text-zinc-600 text-sm mt-1">Connect Vercel Analytics / GA4</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Insights */}
      <div className="bg-black/50 border border-white/10 rounded-2xl p-6">
        <h2 className="text-xl font-black uppercase tracking-tighter mb-6">Quick Insights</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-green-500/20 text-green-400 p-2 rounded-lg">
                <TrendingUp size={20} />
              </div>
              <h3 className="font-bold">Top Performing Page</h3>
            </div>
            <p className="text-zinc-400">/projects — 2.3k views this month</p>
          </div>
          <div className="bg-white/5 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">
                <Target size={20} />
              </div>
              <h3 className="font-bold">Conversion Rate</h3>
            </div>
            <p className="text-zinc-400">3.2% contact → client</p>
          </div>
          <div className="bg-white/5 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-purple-500/20 text-purple-400 p-2 rounded-lg">
                <Clock size={20} />
              </div>
              <h3 className="font-bold">Avg. Session</h3>
            </div>
            <p className="text-zinc-400">4m 12s</p>
          </div>
        </div>
      </div>
    </div>
  );
}