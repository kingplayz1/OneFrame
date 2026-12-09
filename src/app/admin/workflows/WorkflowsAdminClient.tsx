"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Edit, Trash2, ToggleLeft, ToggleRight, X, Zap, Mail, Bell, GitBranch, RefreshCw, Save, Loader2 } from "lucide-react";
import { Workflow } from "@prisma/client";

interface WorkflowsAdminClientProps {
  initialWorkflows: Workflow[];
}

export default function WorkflowsAdminClient({ initialWorkflows }: WorkflowsAdminClientProps) {
  const [workflows, setWorkflows] = useState(initialWorkflows);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    trigger: "PROJECT_STAGE_CHANGED",
    conditions: [] as { field: string; operator: string; value: unknown }[],
    actions: [] as { type: string; config: unknown }[],
    enabled: true,
  });
  const [saving, setSaving] = useState(false);

  const triggers = [
    "PROJECT_STAGE_CHANGED",
    "INVOICE_OVERDUE",
    "LEAD_CREATED",
    "TIME_ENTRY_LOGGED",
    "CONTACT_SUBMITTED",
    "PAYMENT_RECEIVED",
    "CLIENT_STATUS_CHANGED",
    "MEDIA_UPLOADED",
  ];

  const filteredWorkflows = workflows.filter((wf) =>
    wf.name.toLowerCase().includes(search.toLowerCase()) ||
    wf.trigger.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenModal = (wf?: Workflow) => {
    if (wf) {
      setEditingWorkflow(wf);
      setFormData({
        name: wf.name,
        trigger: wf.trigger,
        conditions: [...(wf.conditions || []) as { field: string; operator: string; value: unknown }[]],
        actions: [...(wf.actions || []) as { type: string; config: unknown }[]],
        enabled: wf.enabled,
      });
    } else {
      setEditingWorkflow(null);
      setFormData({
        name: "",
        trigger: "PROJECT_STAGE_CHANGED",
        conditions: [] as { field: string; operator: string; value: unknown }[],
        actions: [] as { type: string; config: unknown }[],
        enabled: true,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingWorkflow(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const data = {
      name: formData.name,
      trigger: formData.trigger,
      conditions: formData.conditions,
      actions: formData.actions,
      enabled: formData.enabled,
    };

    try {
      if (editingWorkflow) {
        const updated = await fetch(`/api/admin/workflows/${editingWorkflow.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setWorkflows(workflows.map(w => w.id === editingWorkflow.id ? updated : w));
      } else {
        const created = await fetch("/api/admin/workflows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setWorkflows([created, ...workflows]);
      }
      handleCloseModal();
    } catch (err) {
      console.error("Failed to save workflow:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this workflow? This action cannot be undone.")) return;
    try {
      await fetch(`/api/admin/workflows/${id}`, { method: "DELETE" });
      setWorkflows(workflows.filter(w => w.id !== id));
    } catch (err) {
      console.error("Failed to delete workflow:", err);
    }
  };

  const handleToggleEnabled = async (id: string, current: boolean) => {
    try {
      const updated = await fetch(`/api/admin/workflows/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !current }),
      }).then(r => r.json());
      setWorkflows(workflows.map(w => w.id === id ? updated : w));
    } catch (err) {
      console.error("Failed to toggle workflow:", err);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Workflows</h1>
          <p className="text-zinc-400 font-light">Automation engine — Triggers, conditions & actions</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-brand-accent/20 hover:bg-brand-accent/30 border border-brand-accent/30 text-brand-accent px-5 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-colors">
          <Plus size={18} /> New Workflow
        </button>
      </header>

      {/* Search */}
      <div className="bg-black/50 border border-white/10 p-4 rounded-2xl">
        <div className="relative max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input
            type="text"
            placeholder="Search workflows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Workflows Table */}
      <div className="bg-black/50 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10 bg-black/30">
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Name</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Trigger</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Conditions</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Actions</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Status</th>
                <th className="px-6 py-4 text-right text-xs font-black uppercase tracking-widest text-zinc-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredWorkflows.map((wf) => (
                <tr key={wf.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${wf.enabled ? "bg-green-500/20" : "bg-zinc-500/20"}`}>
                        <Zap className={`${wf.enabled ? "text-green-400" : "text-zinc-500"}`} size={16} />
                      </div>
                      <span className="font-bold text-white">{wf.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-zinc-300 font-mono text-sm bg-black/30 px-2 py-1 rounded">{wf.trigger}</code>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-zinc-400 text-sm">
                      {Array.isArray(wf.conditions) ? wf.conditions.length : 0} condition{Array.isArray(wf.conditions) && wf.conditions.length !== 1 ? "s" : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-zinc-400 text-sm">
                      {Array.isArray(wf.actions) ? wf.actions.length : 0} action{Array.isArray(wf.actions) && wf.actions.length !== 1 ? "s" : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleEnabled(wf.id, wf.enabled)}
                      className="flex items-center gap-2"
                    >
                      {wf.enabled ? (
                        <ToggleRight className="text-green-400" size={24} />
                      ) : (
                        <ToggleLeft className="text-zinc-500" size={24} />
                      )}
                      <span className={`${wf.enabled ? "text-green-400" : "text-zinc-500"} font-bold uppercase tracking-widest text-xs`}>
                        {wf.enabled ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleOpenModal(wf)} className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Edit">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDelete(wf.id)} className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredWorkflows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <Zap size={48} className="mx-auto text-zinc-600 mb-4" />
                    <p className="text-zinc-500 font-light">No workflows found. Click "New Workflow" to create one.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
              className="bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <h2 className="text-xl font-black uppercase tracking-tighter">{editingWorkflow ? "Edit Workflow" : "New Workflow"}</h2>
                <button onClick={handleCloseModal} className="text-zinc-500 hover:text-white p-2"><X size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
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
                  <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Trigger *</label>
                  <select
                    value={formData.trigger}
                    onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                  >
                    {triggers.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Enabled</label>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.enabled}
                        onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                        className="w-4 h-4 accent-brand-accent rounded border-zinc-600"
                      />
                      <span className="text-white font-medium">Active</span>
                    </label>
                  </div>
                </div>
                <div className="border-t border-white/10 pt-6">
                  <h3 className="font-bold uppercase tracking-tighter text-lg mb-4">Conditions (JSON)</h3>
                  <textarea
                    value={JSON.stringify(formData.conditions, null, 2)}
                    onChange={(e) => {
                      try {
                        setFormData({ ...formData, conditions: JSON.parse(e.target.value) });
                      } catch {}
                    }}
                    rows={6}
                    className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors font-mono text-sm"
                    placeholder='[{"field": "stage", "operator": "eq", "value": "DELIVERY"}]'
                  />
                </div>
                <div>
                  <h3 className="font-bold uppercase tracking-tighter text-lg mb-4">Actions (JSON)</h3>
                  <textarea
                    value={JSON.stringify(formData.actions, null, 2)}
                    onChange={(e) => {
                      try {
                        setFormData({ ...formData, actions: JSON.parse(e.target.value) });
                      } catch {}
                    }}
                    rows={6}
                    className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors font-mono text-sm"
                    placeholder='[{"type": "EMAIL", "config": {"to": "client", "template": "delivery_ready"}}, {"type": "WEBHOOK", "config": {"url": "https://hooks.slack.com/..."}}]'
                  />
                </div>
                <div className="flex justify-end gap-4 pt-4 border-t border-white/10">
                  <button type="button" onClick={handleCloseModal} className="px-6 py-3 bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="px-6 py-3 bg-brand-accent/20 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/30 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors disabled:opacity-50">
                    {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : (editingWorkflow ? "Save Changes" : "Create Workflow")}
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