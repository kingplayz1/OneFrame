"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Plus, Search, Edit, Trash2, X, Gift, Brain, Folder, FileText, Microscope, Palette, TestTube, Database, Code, Settings, Zap, Calendar, Users } from "lucide-react";

interface AIAdminClientProps {
  initialStats: {
    projectsCreated: number;
    invoicesGenerated: number;
    repliesGenerated: number;
    clientsAssisted: number;
  };
  activeAgents: Array<{
    id: string;
    name: string;
    status: "Active" | "Idle";
    lastRun: string;
    successRate: string;
  }>;
}

export default function AIAdminClient({ initialStats, activeAgents }: AIAdminClientProps) {
  const stats = [
    { label: "Projects Created", value: initialStats.projectsCreated, icon: Gift, color: "text-green-400", bg: "bg-green-500/20" },
    { label: "Invoices Generated", value: initialStats.invoicesGenerated, icon: FileText, color: "text-blue-400", bg: "bg-blue-500/20" },
    { label: "Replies Generated", value: initialStats.repliesGenerated, icon: Zap, color: "text-purple-400", bg: "bg-purple-500/20" },
    { label: "Clients Assisted", value: initialStats.clientsAssisted, icon: Users, color: "text-orange-400", bg: "bg-orange-500/20" },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black uppercase tracking-tighter">AI Assistant</h1>
        <p className="text-zinc-400 font-light mt-1">Intelligent agents — Automate drafting, analysis & creation</p>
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
              </div>
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={stat.color} size={28} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Active Agents */}
      <div className="bg-black/50 border border-white/10 rounded-2xl p-6">
        <h2 className="text-xl font-black uppercase tracking-tighter mb-6">Active Agents</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeAgents.map((agent) => (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.random() * 0.2 }}
              className="bg-white/5 rounded-xl p-6 border border-white/5 flex flex-column"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-black text-white">{agent.name}</h3>
                  <p className="text-zinc-500 text-sm">Agent ID: {agent.id}</p>
                </div>
                <div className={`${agent.status === "Active" ? "bg-green-500/20" : "bg-zinc-500/20"} text-green-400 text-orange-500 p-2 rounded-lg flex items-center gap-2`}>
                  <span className={`text-${agent.status === "Active" ? "green-400" : "zinc-500"} font-bold uppercase tracking-widest text-xs`}>
                    {agent.status}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-white/5">
                <div className="w-10 h-10 rounded-xl bg-black/30 flex items-center justify-center flex-shrink-0">
                  <Zap size={18} />
                </div>
                <div>
                  <p className="font-medium text-white">Last Run: {agent.lastRun}</p>
                  <p className="text-zinc-500 text-xs">Success Rate: {agent.successRate}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}