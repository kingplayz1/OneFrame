"use client";

import React, { useState } from "react";
import { Plus, Trash2, Star, Film, Pencil, ExternalLink } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { PortfolioRecord } from "@/lib/admin/types";
import { isSafeHttpUrl } from "@/lib/admin/super-admin";
import { makeId } from "@/lib/admin/format";
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  Modal,
  Field,
  Input,
  Textarea,
  Switch,
  SectionPanel,
  EmptyState,
} from "../ui";

const EMPTY_FORM = {
  title: "",
  category: "Shorts Editing",
  clientName: "",
  editorName: "",
  description: "",
  thumbnailUrl: "",
  videoUrl: "",
  beforeAfterNote: "",
  tools: "Premiere Pro, After Effects",
  featured: false,
  published: true,
};

export function PortfolioView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioRecord | null>(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    editorName: state.team[0]?.name ?? "",
  });

  const openCreate = () => {
    setEditing(null);
    setFormError("");
    setForm({
      ...EMPTY_FORM,
      editorName: state.team[0]?.name ?? "",
    });
    setOpen(true);
  };

  const openEdit = (item: PortfolioRecord) => {
    setEditing(item);
    setFormError("");
    setForm({
      title: item.title,
      category: item.category,
      clientName: item.clientName,
      editorName: item.editorName,
      description: item.description,
      thumbnailUrl: item.thumbnailUrl,
      videoUrl: item.videoUrl,
      beforeAfterNote: item.beforeAfterNote,
      tools: item.tools.join(", "),
      featured: item.featured,
      published: item.published,
    });
    setOpen(true);
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.title.trim()) {
      setFormError("Please enter a project title.");
      return;
    }
    if (form.thumbnailUrl && !isSafeHttpUrl(form.thumbnailUrl)) {
      setFormError("Thumbnail URL must start with http://, https://, or /.");
      return;
    }
    if (form.videoUrl && !isSafeHttpUrl(form.videoUrl)) {
      setFormError("Video URL must start with http:// or https://.");
      return;
    }
    setFormError("");

    const payload: Omit<PortfolioRecord, "id" | "publishedAt"> = {
      title: form.title.trim(),
      category: form.category.trim() || "Video Editing",
      clientName: form.clientName.trim(),
      editorName: form.editorName.trim(),
      description: form.description.trim(),
      thumbnailUrl: form.thumbnailUrl.trim(),
      videoUrl: form.videoUrl.trim(),
      beforeAfterNote: form.beforeAfterNote.trim(),
      tools: form.tools.split(",").map((s) => s.trim()).filter(Boolean),
      featured: form.featured,
      published: form.published,
    };

    if (editing) {
      updateState(
        (prev) => ({
          ...prev,
          portfolio: prev.portfolio.map((x) =>
            x.id === editing.id ? { ...editing, ...payload } : x
          ),
        }),
        {
          actor: state.settings.ownerName,
          action: "Updated portfolio item",
          entity: payload.title,
          category: "CMS",
        }
      );
      pushToast(`Updated "${payload.title}"`, "success");
    } else {
      updateState(
        (prev) => ({
          ...prev,
          portfolio: [
            {
              id: makeId("pf"),
              ...payload,
              publishedAt: new Date().toISOString().slice(0, 10),
            },
            ...prev.portfolio,
          ],
        }),
        {
          actor: state.settings.ownerName,
          action: "Added portfolio item",
          entity: payload.title,
          category: "CMS",
        }
      );
      pushToast(`Added "${payload.title}" to portfolio`, "success");
    }

    setOpen(false);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Creative Showcase"
        title="Portfolio"
        description="Manage featured case studies, reels, and thumbnails displayed on your public showcase."
        actions={
          <PrimaryButton onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" /> Add Work
          </PrimaryButton>
        }
      />

      {state.portfolio.length === 0 ? (
        <SectionPanel>
          <EmptyState
            icon={<Film className="w-5 h-5" />}
            title="No portfolio items yet"
            description="Click Add Work to publish your first edit, montage, commercial, thumbnail, or brand kit."
            action={
              <PrimaryButton onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Add First Work
              </PrimaryButton>
            }
          />
        </SectionPanel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {state.portfolio.map((item) => (
            <div
              key={item.id}
              className="admin-panel rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-video bg-[#0B0E14] border-b border-white/[0.06] flex items-center justify-center relative overflow-hidden">
                {item.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-zinc-600">
                    <Film className="w-8 h-8" />
                    <span className="text-[11px] font-mono">{item.category}</span>
                  </div>
                )}
                {item.featured && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-md bg-black/70 border border-amber-400/30 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                    <Star className="w-3 h-3 fill-amber-300" /> Featured
                  </span>
                )}
              </div>
              <div className="p-4 space-y-3 flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    {item.category}
                    {item.clientName ? ` · ${item.clientName}` : ""}
                    {item.editorName ? ` · ${item.editorName}` : ""}
                  </div>
                  {item.description && (
                    <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{item.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                  <Switch
                    checked={item.published}
                    label={item.published ? "Published" : "Draft"}
                    onChange={(next) =>
                      updateState((prev) => ({
                        ...prev,
                        portfolio: prev.portfolio.map((x) =>
                          x.id === item.id ? { ...x, published: next } : x
                        ),
                      }))
                    }
                  />
                  <div className="flex items-center gap-1">
                    {item.videoUrl && isSafeHttpUrl(item.videoUrl) && (
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Open video link"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <GhostButton title="Edit item" onClick={() => openEdit(item)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </GhostButton>
                    <GhostButton
                      title="Toggle Featured"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          portfolio: prev.portfolio.map((x) =>
                            x.id === item.id ? { ...x, featured: !x.featured } : x
                          ),
                        }))
                      }
                    >
                      <Star className={`w-3.5 h-3.5 ${item.featured ? "text-amber-400 fill-amber-400" : ""}`} />
                    </GhostButton>
                    <GhostButton
                      danger
                      title="Delete item"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          portfolio: prev.portfolio.filter((x) => x.id !== item.id),
                        }))
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </GhostButton>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Portfolio Item" : "Add Portfolio Item"}
        description="Fill in project details, thumbnail URL, video link, and tools used."
        maxWidth="max-w-2xl"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={() => handleSave()}>
              {editing ? "Save Changes" : "Publish Work"}
            </PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {formError && (
            <div className="sm:col-span-2 rounded-lg bg-rose-500/10 border border-rose-500/25 px-3.5 py-2 text-xs text-rose-300">
              {formError}
            </div>
          )}
          <Field label="Project Title" required>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Valorant Montage 4K"
            />
          </Field>
          <Field label="Category">
            <Input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="e.g. Shorts Editing, Commercial"
            />
          </Field>
          <Field label="Client Name">
            <Input
              value={form.clientName}
              onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              placeholder="Creator or brand name"
            />
          </Field>
          <Field label="Lead Editor">
            <Input
              value={form.editorName}
              onChange={(e) => setForm({ ...form, editorName: e.target.value })}
              placeholder="Editor name"
            />
          </Field>
          <Field label="Thumbnail URL">
            <Input
              value={form.thumbnailUrl}
              onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <Field label="Video / Preview URL">
            <Input
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="https://youtube.com/..."
            />
          </Field>
          {form.thumbnailUrl && isSafeHttpUrl(form.thumbnailUrl) && (
            <div className="sm:col-span-2">
              <div className="text-[11px] text-zinc-400 mb-1.5">Thumbnail Preview</div>
              <div className="aspect-video max-h-40 w-full rounded-lg overflow-hidden bg-[#080B11] border border-white/[0.08]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.thumbnailUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            </div>
          )}
          <div className="sm:col-span-2">
            <Field label="Tools Used (comma-separated)">
              <Input
                value={form.tools}
                onChange={(e) => setForm({ ...form, tools: e.target.value })}
                placeholder="Premiere Pro, After Effects, DaVinci Resolve"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Before / After Note">
              <Input
                value={form.beforeAfterNote}
                onChange={(e) => setForm({ ...form, beforeAfterNote: e.target.value })}
                placeholder="Optional note on raw footage vs final grade/edit"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description">
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief summary of the edit, pacing, VFX, or color work..."
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
            <Switch
              checked={form.published}
              label="Publish immediately"
              onChange={(next) => setForm({ ...form, published: next })}
            />
            <Switch
              checked={form.featured}
              label="Mark as featured"
              onChange={(next) => setForm({ ...form, featured: next })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
