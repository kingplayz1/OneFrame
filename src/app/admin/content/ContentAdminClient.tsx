"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Edit, Trash2, Eye, X, FileText, FileCode, Image, Video, LayoutGrid, Layers, Mail, Package, Star, RotateCcw, Globe } from "lucide-react";
import { ContentBlock } from "@prisma/client";

interface ContentBlockJson {
  [key: string]: unknown;
}

interface ContentAdminClientProps {
  initialContentBlocks: ContentBlock[];
}

export default function ContentAdminClient({ initialContentBlocks }: ContentAdminClientProps) {
  const [contentBlocks, setContentBlocks] = useState(initialContentBlocks);
  const [search, setSearch] = useState("");
  const [pageFilter, setPageFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ContentBlock | null>(null);
  const [formData, setFormData] = useState({
    key: "",
    page: "home",
    type: "RICH_TEXT",
    content: {} as Record<string, unknown>,
    locale: "en",
    status: "DRAFT",
  });

  const pages = ["home", "about", "services", "contact", "global", "projects", "team"];
  const types = ["RICH_TEXT", "MARKDOWN", "IMAGE", "VIDEO", "GALLERY", "JSON", "COMPONENT"];
  const statuses = ["DRAFT", "PUBLISHED", "ARCHIVED"];

  const filteredBlocks = contentBlocks.filter((block) => {
    const matchesSearch = block.key.toLowerCase().includes(search.toLowerCase()) ||
      JSON.stringify(block.content).toLowerCase().includes(search.toLowerCase());
    const matchesPage = pageFilter === "ALL" || block.page === pageFilter;
    const matchesType = typeFilter === "ALL" || block.type === typeFilter;
    const matchesStatus = statusFilter === "ALL" || block.status === statusFilter;
    return matchesSearch && matchesPage && matchesType && matchesStatus;
  });

  const handleOpenModal = (block?: ContentBlock) => {
    if (block) {
      setEditingBlock(block);
      setFormData({
        key: block.key,
        page: block.page,
        type: block.type,
        content: block.content as unknown as Record<string, unknown>,
        locale: block.locale,
        status: block.status,
      });
    } else {
      setEditingBlock(null);
      setFormData({
        key: "",
        page: "home",
        type: "RICH_TEXT",
        content: {},
        locale: "en",
        status: "DRAFT",
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingBlock(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      key: formData.key,
      page: formData.page,
      type: formData.type,
      content: formData.content,
      locale: formData.locale,
      status: formData.status,
    };

    try {
      if (editingBlock) {
        const updated = await fetch(`/api/admin/content/${editingBlock.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setContentBlocks(contentBlocks.map(b => b.id === editingBlock.id ? updated : b));
      } else {
        const created = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setContentBlocks([created, ...contentBlocks]);
      }
      handleCloseModal();
    } catch (err) {
      console.error("Failed to save content block:", err);
    }
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    let parsed = formData.content;
    try {
      parsed = JSON.parse(e.target.value);
    } catch {
      // Ignore invalid JSON while typing
    }
    setFormData({ ...formData, content: parsed });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this content block? This action cannot be undone.")) return;
    try {
      await fetch(`/api/admin/content/${id}`, { method: "DELETE" });
      setContentBlocks(contentBlocks.filter(b => b.id !== id));
    } catch (err) {
      console.error("Failed to delete content block:", err);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "RICH_TEXT": return <FileText className="text-blue-500" size={18} />;
      case "MARKDOWN": return <FileCode className="text-green-500" size={18} />;
      case "IMAGE": return <Image className="text-purple-500" size={18} />;
      case "VIDEO": return <Video className="text-red-500" size={18} />;
      case "GALLERY": return <LayoutGrid className="text-orange-500" size={18} />;
      case "JSON": return <Layers className="text-cyan-500" size={18} />;
      case "COMPONENT": return <Package className="text-pink-500" size={18} />;
      default: return <FileText className="text-gray-500" size={18} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "DRAFT": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "PUBLISHED": return "bg-green-500/20 text-green-400 border-green-500/30";
      case "ARCHIVED": return "bg-zinc-500/20 text-zinc-500 border-zinc-500/30";
      default: return "bg-white/10 text-white border-white/20";
    }
  };

  const getPageIcon = (page: string) => {
    switch (page) {
      case "home": return <Globe className="text-brand-accent" size={14} />;
      case "about": return <FileText className="text-blue-400" size={14} />;
      case "services": return <Star className="text-yellow-400" size={14} />;
      case "contact": return <Mail className="text-green-400" size={14} />;
      case "projects": return <Package className="text-purple-400" size={14} />;
      case "team": return <RotateCcw className="text-orange-400" size={14} />;
      default: return <FileText className="text-gray-400" size={14} />;
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Content Blocks</h1>
          <p className="text-zinc-400 font-light">Page builder — Structured content for all pages</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-brand-accent/20 hover:bg-brand-accent/30 border border-brand-accent/30 text-brand-accent px-5 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-colors">
          <Plus size={18} /> New Block
        </button>
      </header>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-black/50 border border-white/10 p-4 rounded-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input
            type="text"
            placeholder="Search content blocks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
        <select
          value={pageFilter}
          onChange={(e) => setPageFilter(e.target.value)}
          className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
        >
          <option value="ALL">All Pages</option>
          {pages.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
        >
          <option value="ALL">All Types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
        >
          <option value="ALL">All Statuses</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Content Blocks Table */}
      <div className="bg-black/50 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10 bg-black/30">
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Key</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Page</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Type</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Status</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Locale</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Version</th>
                <th className="px-6 py-4 text-left text-xs font-black uppercase tracking-widest text-zinc-400">Updated</th>
                <th className="px-6 py-4 text-right text-xs font-black uppercase tracking-widest text-zinc-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBlocks.map((block) => (
                <tr key={block.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <code className="text-white font-mono text-sm">{block.key}</code>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getPageIcon(block.page)}
                      <span className="text-zinc-300 capitalize">{block.page}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(block.type)}
                      <span className="text-zinc-300 text-sm">{block.type}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded text-[10px] font-mono uppercase tracking-widest ${getStatusColor(block.status)}`}>
                      {block.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-zinc-400 text-sm">{block.locale}</td>
                  <td className="px-6 py-4 text-zinc-400 text-sm font-mono">v{block.version}</td>
                  <td className="px-6 py-4 text-zinc-400 text-sm font-mono">
                    {new Date(block.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleOpenModal(block)} className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Edit">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDelete(block.id)} className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBlocks.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <FileText size={48} className="mx-auto text-zinc-600 mb-4" />
                    <p className="text-zinc-500 font-light">No content blocks found. Click "New Block" to add one.</p>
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
                <h2 className="text-xl font-black uppercase tracking-tighter">{editingBlock ? "Edit Content Block" : "New Content Block"}</h2>
                <button onClick={handleCloseModal} className="text-zinc-500 hover:text-white p-2"><X size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Key *</label>
                    <input
                      type="text"
                      value={formData.key}
                      onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                      placeholder="e.g., hero.about, footer.contact"
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Page *</label>
                    <select
                      value={formData.page}
                      onChange={(e) => setFormData({ ...formData, page: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    >
                      {pages.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Type *</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    >
                      {types.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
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
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Locale *</label>
                    <input
                      type="text"
                      value={formData.locale}
                      onChange={(e) => setFormData({ ...formData, locale: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Content (JSON)</label>
                    <textarea
                      value={JSON.stringify(formData.content, null, 2)}
                      onChange={(e) => {
                        try {
                          setFormData({ ...formData, content: JSON.parse(e.target.value) });
                        } catch {
                          // Ignore invalid JSON while typing
                        }
                      }}
                      rows={12}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors font-mono text-sm"
                      placeholder='{"title": "Welcome", "subtitle": "Video editing studio"}'
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-4 pt-4 border-t border-white/10">
                  <button type="button" onClick={handleCloseModal} className="px-6 py-3 bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="px-6 py-3 bg-brand-accent/20 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/30 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    {editingBlock ? "Save Changes" : "Create Block"}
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