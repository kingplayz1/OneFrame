"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Mail, Phone, MapPin, Building2, DollarSign, Calendar, X, ChevronDown, UserPlus, ArrowUpDown } from "lucide-react";
import { Client, Editor } from "@prisma/client";

interface ClientsAdminClientProps {
  initialClients: (Client & { assignedTo: { id: string; name: string } | null })[];
  editors: Editor[];
}

export default function ClientsAdminClient({ initialClients, editors }: ClientsAdminClientProps) {
  const [clients, setClients] = useState(initialClients);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<(Client & { assignedTo: { id: string; name: string } | null }) | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    website: "",
    status: "LEAD",
    source: "",
    assignedToId: "",
    tags: "",
    notes: "",
    address: "",
    city: "",
    state: "",
    country: "",
  });

  const statuses = ["LEAD", "QUALIFIED", "ACTIVE", "PAST", "ARCHIVED"];
  const sources = ["REFERRAL", "INBOUND", "OUTBOUND", "SOCIAL", "EVENT"];

  const filteredClients = clients.filter((client) => {
    const matchesSearch = client.name.toLowerCase().includes(search.toLowerCase()) ||
      client.email.toLowerCase().includes(search.toLowerCase()) ||
      (client.company && client.company.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === "ALL" || client.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenModal = (client?: typeof editingClient) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        name: client.name,
        company: client.company || "",
        email: client.email,
        phone: client.phone || "",
        website: client.website || "",
        status: client.status,
        source: client.source || "",
        assignedToId: client.assignedToId || "",
        tags: client.tags.join(", "),
        notes: client.notes || "",
        address: client.address || "",
        city: client.city || "",
        state: client.state || "",
        country: client.country || "",
      });
    } else {
      setEditingClient(null);
      setFormData({
        name: "",
        company: "",
        email: "",
        phone: "",
        website: "",
        status: "LEAD",
        source: "",
        assignedToId: "",
        tags: "",
        notes: "",
        address: "",
        city: "",
        state: "",
        country: "",
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingClient(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: formData.name,
      company: formData.company || null,
      email: formData.email,
      phone: formData.phone || null,
      website: formData.website || null,
      status: formData.status,
      source: formData.source || null,
      assignedToId: formData.assignedToId || null,
      tags: formData.tags.split(",").map(t => t.trim()).filter(Boolean),
      notes: formData.notes || null,
      address: formData.address || null,
      city: formData.city || null,
      state: formData.state || null,
      country: formData.country || null,
    };

    try {
      if (editingClient) {
        const updated = await fetch(`/api/admin/clients/${editingClient.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setClients(clients.map(c => c.id === editingClient.id ? updated : c));
      } else {
        const created = await fetch("/api/admin/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setClients([created, ...clients]);
      }
      handleCloseModal();
    } catch (err) {
      console.error("Failed to save client:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this client? This action cannot be undone.")) return;
    try {
      await fetch(`/api/admin/clients/${id}`, { method: "DELETE" });
      setClients(clients.filter(c => c.id !== id));
    } catch (err) {
      console.error("Failed to delete client:", err);
    }
  };

  const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "LEAD": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
      case "QUALIFIED": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      case "ACTIVE": return "bg-green-500/20 text-green-400 border-green-500/30";
      case "PAST": return "bg-purple-500/20 text-purple-400 border-purple-500/30";
      case "ARCHIVED": return "bg-zinc-500/20 text-zinc-500 border-zinc-500/30";
      default: return "bg-white/10 text-white border-white/20";
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Client Pipeline</h1>
          <p className="text-zinc-400 font-light">CRM — Manage relationships, track lifetime value</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-brand-accent/20 hover:bg-brand-accent/30 border border-brand-accent/30 text-brand-accent px-5 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-colors">
          <Plus size={18} /> New Client
        </button>
      </header>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-black/50 border border-white/10 p-4 rounded-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
        >
          <option value="ALL">All Statuses</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Pipeline Board View */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {statuses.map((status) => (
          <motion.div
            key={status}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: statuses.indexOf(status) * 0.1 }}
            className="bg-black/50 border border-white/10 rounded-2xl p-4 flex flex-col min-h-[600px]"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black uppercase tracking-widest text-sm flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${status === "LEAD" ? "bg-gray-500" : status === "QUALIFIED" ? "bg-blue-500" : status === "ACTIVE" ? "bg-green-500" : status === "PAST" ? "bg-purple-500" : "bg-zinc-500"}`}></span>
                {status}
              </h2>
              <span className="text-[10px] font-mono text-zinc-500 bg-white/5 px-2 py-1 rounded">
                {filteredClients.filter(c => c.status === status).length}
              </span>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto pr-2 min-h-[500px]">
              {filteredClients.filter(c => c.status === status).map((client) => (
                <motion.div
                  key={client.id}
                  layout
                  className="bg-white/5 border border-white/10 rounded-xl p-4 hover:border-white/20 transition-colors group cursor-pointer"
                  onClick={() => handleOpenModal(client)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white truncate">{client.name}</h3>
                      {client.company && <p className="text-zinc-400 text-sm truncate">{client.company}</p>}
                    </div>
                    <span className={`px-2 py-1 rounded text-[10px] font-mono uppercase tracking-widest ${getStatusColor(client.status)}`}>
                      {client.status}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm text-zinc-400">
                    <div className="flex items-center gap-2">
                      <Mail size={14} /> {client.email}
                    </div>
                    {client.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={14} /> {client.phone}
                      </div>
                    )}
                    {client.address && (
                      <div className="flex items-center gap-2">
                        <MapPin size={14} /> {client.address}, {client.city || ""} {client.state || ""}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                      <DollarSign size={14} className="text-green-500" />
                      <span className="font-bold text-green-500">{formatCurrency(client.lifetimeValue)}</span>
                      <span className="text-[10px] text-zinc-500">LTV</span>
                      <span className="text-[10px] text-zinc-500 ml-auto">×{client.totalProjects}</span>
                    </div>
                    {client.assignedTo && (
                      <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                        <UserPlus size={14} className="text-brand-accent" />
                        <span className="font-medium text-brand-accent">{client.assignedTo.name}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {filteredClients.filter(c => c.status === status).length === 0 && (
                <p className="text-zinc-600 font-light italic text-center py-8">No clients in this stage</p>
              )}
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="mt-4 w-full text-center py-2 text-zinc-500 hover:text-white text-sm font-bold uppercase tracking-widest transition-colors"
            >
              + Add {status}
            </button>
          </motion.div>
        ))}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={handleCloseModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <h2 className="text-xl font-black uppercase tracking-tighter">{editingClient ? "Edit Client" : "New Client"}</h2>
                <button onClick={handleCloseModal} className="text-zinc-500 hover:text-white p-2"><X size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Company</label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Email *</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Website</label>
                    <input
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Status *</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    >
                      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Source</label>
                    <select
                      value={formData.source}
                      onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    >
                      <option value="">Select source</option>
                      {sources.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Assigned To</label>
                    <select
                      value={formData.assignedToId}
                      onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    >
                      <option value="">Unassigned</option>
                      {editors.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Tags (comma separated)</label>
                    <input
                      type="text"
                      value={formData.tags}
                      onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={3}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors resize-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <h4 className="font-bold uppercase tracking-widest text-sm text-zinc-400 mb-4 border-t border-white/10 pt-4">Address</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Street</label>
                        <input
                          type="text"
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">City</label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">State</label>
                        <input
                          type="text"
                          value={formData.state}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Country</label>
                        <input
                          type="text"
                          value={formData.country}
                          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-4 pt-4 border-t border-white/10">
                  <button type="button" onClick={handleCloseModal} className="px-6 py-3 bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="px-6 py-3 bg-brand-accent/20 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/30 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    {editingClient ? "Save Changes" : "Create Client"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}