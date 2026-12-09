"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, FileVideo, FileImage, FileText, Upload, Download, Eye, X, ChevronDown, FolderKanban, Tag, Calendar, ArrowUpDown } from "lucide-react";
import { MediaAsset, Project, Editor } from "@prisma/client";

interface MediaAdminClientProps {
  initialMediaAssets: (MediaAsset & { project: { id: string; title: string } | null; editor: { id: string; name: string } })[];
  projects: Project[];
  editors: Editor[];
}

export default function MediaAdminClient({ initialMediaAssets, projects, editors }: MediaAdminClientProps) {
  const [mediaAssets, setMediaAssets] = useState(initialMediaAssets);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<(MediaAsset & { project: { id: string; title: string } | null; editor: { id: string; name: string } }) | null>(null);
  const [formData, setFormData] = useState({
    projectId: "",
    editorId: "",
    filename: "",
    originalName: "",
    mimeType: "",
    type: "RAW",
    status: "UPLOADED",
    tags: "",
    size: 0,
    url: "",
    thumbnailUrl: "",
  });

  const types = ["RAW", "EDIT", "EXPORT", "DELIVERABLE", "REFERENCE", "CONTRACT", "OTHER"];
  const statuses = ["UPLOADED", "PROCESSING", "READY", "ARCHIVED"];

  const filteredAssets = mediaAssets.filter((asset) => {
    const matchesSearch = asset.originalName.toLowerCase().includes(search.toLowerCase()) ||
      asset.filename.toLowerCase().includes(search.toLowerCase()) ||
      (asset.project && asset.project.title.toLowerCase().includes(search.toLowerCase()));
    const matchesType = typeFilter === "ALL" || asset.type === typeFilter;
    const matchesStatus = statusFilter === "ALL" || asset.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleOpenModal = (asset?: typeof editingAsset) => {
    if (asset) {
      setEditingAsset(asset);
      setFormData({
        projectId: asset.projectId || "",
        editorId: asset.editorId,
        filename: asset.filename,
        originalName: asset.originalName,
        mimeType: asset.mimeType,
        type: asset.type,
        status: asset.status,
        tags: asset.tags.join(", "),
        size: asset.size,
        url: asset.url,
        thumbnailUrl: asset.thumbnailUrl || "",
      });
    } else {
      setEditingAsset(null);
      setFormData({
        projectId: "",
        editorId: "",
        filename: "",
        originalName: "",
        mimeType: "",
        type: "RAW",
        status: "UPLOADED",
        tags: "",
        size: 0,
        url: "",
        thumbnailUrl: "",
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAsset(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      projectId: formData.projectId || null,
      editorId: formData.editorId,
      filename: formData.filename,
      originalName: formData.originalName,
      mimeType: formData.mimeType,
      type: formData.type,
      status: formData.status,
      tags: formData.tags.split(",").map(t => t.trim()).filter(Boolean),
      size: formData.size,
      url: formData.url,
      thumbnailUrl: formData.thumbnailUrl || null,
    };

    try {
      if (editingAsset) {
        const updated = await fetch(`/api/admin/media/${editingAsset.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setMediaAssets(mediaAssets.map(m => m.id === editingAsset.id ? updated : m));
      } else {
        const created = await fetch("/api/admin/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }).then(r => r.json());
        setMediaAssets([created, ...mediaAssets]);
      }
      handleCloseModal();
    } catch (err) {
      console.error("Failed to save media asset:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this media asset? This action cannot be undone.")) return;
    try {
      await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
      setMediaAssets(mediaAssets.filter(m => m.id !== id));
    } catch (err) {
      console.error("Failed to delete media asset:", err);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getTypeIcon = (mimeType: string) => {
    if (mimeType.startsWith("video/")) return <FileVideo className="text-blue-500" size={18} />;
    if (mimeType.startsWith("image/")) return <FileImage className="text-green-500" size={18} />;
    return <FileText className="text-gray-500" size={18} />;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "UPLOADED": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
      case "PROCESSING": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "READY": return "bg-green-500/20 text-green-400 border-green-500/30";
      case "ARCHIVED": return "bg-zinc-500/20 text-zinc-500 border-zinc-500/30";
      default: return "bg-white/10 text-white border-white/20";
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Media Library</h1>
          <p className="text-zinc-400 font-light">Asset management — Raw, edits, exports, deliverables</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-brand-accent/20 hover:bg-brand-accent/30 border border-brand-accent/30 text-brand-accent px-5 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-colors">
          <Plus size={18} /> New Asset
        </button>
      </header>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-black/50 border border-white/10 p-4 rounded-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input
            type="text"
            placeholder="Search assets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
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

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredAssets.map((asset) => (
          <motion.div
            key={asset.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-black/50 border border-white/10 rounded-2xl p-4 flex flex-col hover:border-white/20 transition-colors group"
          >
            <div className="relative aspect-video bg-zinc-900 rounded-xl overflow-hidden mb-4 flex items-center justify-center">
              {asset.thumbnailUrl && (
                <img src={asset.thumbnailUrl} alt={asset.originalName} className="w-full h-full object-cover" />
              )}
              {!asset.thumbnailUrl && (
                <div className="text-zinc-600">
                  {getTypeIcon(asset.mimeType)}
                </div>
              )}
              <div className="absolute top-2 right-2">
                <span className={`px-2 py-1 rounded text-[10px] font-mono uppercase tracking-widest ${getStatusColor(asset.status)}`}>
                  {asset.status}
                </span>
              </div>
              <div className="absolute bottom-2 left-2">
                <span className="px-2 py-1 rounded text-[10px] font-mono uppercase tracking-widest bg-black/80 text-white">
                  {asset.type}
                </span>
              </div>
            </div>
            <div className="flex-1 flex flex-col">
              <h3 className="font-bold text-white truncate mb-1">{asset.originalName}</h3>
              <p className="text-zinc-500 text-sm truncate mb-2">{asset.filename}</p>
              {asset.project && (
                <p className="text-brand-accent text-sm font-medium mb-1">{asset.project.title}</p>
              )}
              <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
                <span>{formatBytes(asset.size)}</span>
                <span>•</span>
                <span>{asset.mimeType}</span>
              </div>
              <div className="flex items-center gap-2 mt-auto pt-3 border-t border-white/5">
                <button onClick={() => handleOpenModal(asset)} className="flex-1 text-center py-2 text-zinc-400 hover:text-white text-sm font-bold uppercase tracking-widest transition-colors">
                  Edit
                </button>
                <button onClick={() => handleDelete(asset.id)} className="flex-1 text-center py-2 text-red-500 hover:text-red-400 text-sm font-bold uppercase tracking-widest transition-colors">
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {filteredAssets.length === 0 && (
          <div className="col-span-full text-center py-16">
            <FolderKanban size={48} className="mx-auto text-zinc-600 mb-4" />
            <p className="text-zinc-500 font-light">No media assets found. Click "New Asset" to add one.</p>
          </div>
        )}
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
                <h2 className="text-xl font-black uppercase tracking-tighter">{editingAsset ? "Edit Media Asset" : "New Media Asset"}</h2>
                <button onClick={handleCloseModal} className="text-zinc-500 hover:text-white p-2"><X size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Project</label>
                    <select
                      value={formData.projectId}
                      onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    >
                      <option value="">No Project</option>
                      {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Editor *</label>
                    <select
                      value={formData.editorId}
                      onChange={(e) => setFormData({ ...formData, editorId: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    >
                      {editors.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Original Name *</label>
                    <input
                      type="text"
                      value={formData.originalName}
                      onChange={(e) => setFormData({ ...formData, originalName: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Filename *</label>
                    <input
                      type="text"
                      value={formData.filename}
                      onChange={(e) => setFormData({ ...formData, filename: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">MIME Type *</label>
                    <input
                      type="text"
                      value={formData.mimeType}
                      onChange={(e) => setFormData({ ...formData, mimeType: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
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
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Size (bytes)</label>
                    <input
                      type="number"
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: parseInt(e.target.value) || 0 })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">URL *</label>
                    <input
                      type="url"
                      value={formData.url}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Thumbnail URL</label>
                    <input
                      type="url"
                      value={formData.thumbnailUrl}
                      onChange={(e) => setFormData({ ...formData, thumbnailUrl: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                    />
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
                </div>
                <div className="flex justify-end gap-4 pt-4 border-t border-white/10">
                  <button type="button" onClick={handleCloseModal} className="px-6 py-3 bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="px-6 py-3 bg-brand-accent/20 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/30 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    {editingAsset ? "Save Changes" : "Create Asset"}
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