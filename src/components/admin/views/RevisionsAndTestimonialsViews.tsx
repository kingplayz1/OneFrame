"use client";

import React, { useState } from "react";
import { Plus, Star, Check, X, Trash2 } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { RevisionRecord } from "@/lib/admin/types";
import { makeId } from "@/lib/admin/format";
import {
  PageHeader,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  Modal,
  Field,
  Input,
  Select,
  Textarea,
  Switch,
} from "../ui";

export function RevisionsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    projectId: state.projects[0]?.id ?? "",
    timestamp: "00:35",
    clientComment: "",
    attachmentLabel: "",
  });

  const projectLabel = (id: string) => {
    const p = state.projects.find((x) => x.id === id);
    return p ? `${p.code} · ${p.name}` : "Project";
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientComment.trim()) return;
    const revNum = state.revisions.filter((r) => r.projectId === form.projectId).length + 1;
    updateState(
      (prev) => ({
        ...prev,
        revisions: [
          {
            id: makeId("rev"),
            projectId: form.projectId,
            revisionNumber: revNum,
            timestamp: form.timestamp || "00:00",
            clientComment: form.clientComment.trim(),
            editorResponse: "",
            attachmentLabel: form.attachmentLabel,
            status: "Open",
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.revisions,
        ],
      }),
      { actor: state.settings.ownerName, action: "Logged revision", entity: `${projectLabel(form.projectId)} @ ${form.timestamp}`, category: "Project" }
    );
    pushToast("Revision added", "success");
    setOpen(false);
    setForm({ ...form, clientComment: "", attachmentLabel: "" });
  };

  const setRevStatus = (id: string, status: RevisionRecord["status"]) => {
    updateState((prev) => ({
      ...prev,
      revisions: prev.revisions.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    pushToast(`Marked ${status}`, "info");
  };

  const saveResponse = (id: string) => {
    const text = (replyDrafts[id] ?? "").trim();
    if (!text) return;
    updateState((prev) => ({
      ...prev,
      revisions: prev.revisions.map((r) =>
        r.id === id ? { ...r, editorResponse: text, status: "Resolved" } : r
      ),
    }));
    setReplyDrafts({ ...replyDrafts, [id]: "" });
    pushToast("Editor response saved", "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revisions & Feedback"
        description="Timestamped client feedback synced directly with the Client Portal."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Log Revision
          </PrimaryButton>
        }
      />

      <div className="space-y-4">
        {state.revisions.map((rev) => (
          <SectionPanel key={rev.id}>
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-zinc-400">{projectLabel(rev.projectId)}</div>
                  <div className="text-sm font-semibold text-white mt-0.5 flex items-center gap-2">
                    <span className="font-mono text-[#38bdf8]">@{rev.timestamp}</span>
                    <span>Revision #{rev.revisionNumber}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusLabel status={rev.status} />
                  <GhostButton title="Approve" onClick={() => setRevStatus(rev.id, "Approved")} className="text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                  </GhostButton>
                  <GhostButton title="Reject" danger onClick={() => setRevStatus(rev.id, "Rejected")}>
                    <X className="w-3.5 h-3.5" />
                  </GhostButton>
                </div>
              </div>

              <p className="text-xs text-zinc-200 leading-relaxed bg-white/[0.03] border border-white/[0.06] rounded-lg px-4 py-3">
                {rev.clientComment}
              </p>

              {rev.editorResponse ? (
                <div className="text-xs text-emerald-300 bg-emerald-500/[0.06] border border-emerald-500/20 rounded-lg px-4 py-2.5">
                  <span className="font-medium text-emerald-400">Editor Response: </span>
                  {rev.editorResponse}
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    value={replyDrafts[rev.id] ?? ""}
                    onChange={(e) => setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })}
                    placeholder="Write editor fix note and resolve..."
                  />
                  <SecondaryButton onClick={() => saveResponse(rev.id)}>Reply & Resolve</SecondaryButton>
                </div>
              )}
            </div>
          </SectionPanel>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Log Timestamped Revision"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleAdd}>Save Revision</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Project">
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Timestamp (mm:ss)">
            <Input value={form.timestamp} onChange={(e) => setForm({ ...form, timestamp: e.target.value })} placeholder="00:35" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Feedback Comment" required>
              <Textarea value={form.clientComment} onChange={(e) => setForm({ ...form, clientComment: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Attachment Note (optional)">
              <Input value={form.attachmentLabel} onChange={(e) => setForm({ ...form, attachmentLabel: e.target.value })} placeholder="Screenshot or ref clip" />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function TestimonialsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    clientName: "",
    role: "YouTuber",
    projectName: "",
    review: "",
    rating: 5,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim() || !form.review.trim()) return;
    updateState(
      (prev) => ({
        ...prev,
        testimonials: [
          {
            id: makeId("tst"),
            ...form,
            rating: Number(form.rating),
            approved: true,
            displayed: true,
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.testimonials,
        ],
      }),
      { actor: state.settings.ownerName, action: "Added testimonial", entity: form.clientName, category: "CMS" }
    );
    pushToast("Testimonial saved", "success");
    setOpen(false);
    setForm({ clientName: "", role: "YouTuber", projectName: "", review: "", rating: 5 });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews & Testimonials"
        description="Approve client reviews and control which ones appear on the public website."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Review
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.testimonials.map((t) => (
          <SectionPanel key={t.id}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">{t.clientName}</div>
                  <div className="text-[11px] text-zinc-400">{t.role} · {t.projectName}</div>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">&ldquo;{t.review}&rdquo;</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
                <div className="flex items-center gap-4">
                  <Switch
                    checked={t.approved}
                    label="Approved"
                    onChange={(next) =>
                      updateState((prev) => ({
                        ...prev,
                        testimonials: prev.testimonials.map((x) => (x.id === t.id ? { ...x, approved: next } : x)),
                      }))
                    }
                  />
                  <Switch
                    checked={t.displayed}
                    label="Display"
                    onChange={(next) =>
                      updateState((prev) => ({
                        ...prev,
                        testimonials: prev.testimonials.map((x) => (x.id === t.id ? { ...x, displayed: next } : x)),
                      }))
                    }
                  />
                </div>
                <GhostButton
                  danger
                  onClick={() =>
                    updateState((prev) => ({ ...prev, testimonials: prev.testimonials.filter((x) => x.id !== t.id) }))
                  }
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </GhostButton>
              </div>
            </div>
          </SectionPanel>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Client Review"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>Save Review</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Client Name" required>
            <Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
          </Field>
          <Field label="Role / Channel">
            <Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          </Field>
          <Field label="Project Name">
            <Input value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} />
          </Field>
          <Field label="Rating">
            <Select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
              <option value={5}>5 Stars</option>
              <option value={4}>4 Stars</option>
              <option value={3}>3 Stars</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Review" required>
              <Textarea value={form.review} onChange={(e) => setForm({ ...form, review: e.target.value })} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
