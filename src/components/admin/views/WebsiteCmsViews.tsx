"use client";

import React, { useState } from "react";
import { Plus, Trash2, Check, UserPlus, ExternalLink } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { ContactSubmissionRecord } from "@/lib/admin/types";
import { formatShortDate, makeId } from "@/lib/admin/format";
import { isSafeHttpUrl } from "@/lib/admin/super-admin";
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

export function WebsiteBuilderView() {
  const { state, updateState, pushToast } = useAdminStore();
  const w = state.website;

  const patch = (next: Partial<typeof w>) => {
    updateState((prev) => ({
      ...prev,
      website: { ...prev.website, ...next, hasUnpublishedChanges: true },
    }));
  };

  const publish = () => {
    updateState(
      (prev) => ({
        ...prev,
        website: {
          ...prev.website,
          publishedAt: new Date().toISOString().slice(0, 10),
          hasUnpublishedChanges: false,
        },
      }),
      { actor: state.settings.ownerName, action: "Published website updates", entity: "Live site", category: "CMS" }
    );
    pushToast("Website content published", "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website Builder"
        description="Edit your hero copy, announcement bar, CTA labels, and preview changes before publishing."
        actions={
          <>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.1] text-zinc-200 text-xs font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Live Site
            </a>
            <PrimaryButton onClick={publish}>
              <Check className="w-3.5 h-3.5" /> {w.hasUnpublishedChanges ? "Publish Changes" : "Published"}
            </PrimaryButton>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionPanel title="Hero & Announcement Controls">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <div>
                <div className="text-xs font-medium text-white">Announcement Bar</div>
                <div className="text-[11px] text-zinc-400">Display a top promo banner on the public site.</div>
              </div>
              <Switch checked={w.announcementEnabled} onChange={(next) => patch({ announcementEnabled: next })} />
            </div>
            <Field label="Announcement Message">
              <Input value={w.announcementBar} onChange={(e) => patch({ announcementBar: e.target.value })} />
            </Field>
            <Field label="Hero Eyebrow">
              <Input value={w.heroEyebrow} onChange={(e) => patch({ heroEyebrow: e.target.value })} />
            </Field>
            <Field label="Hero Title">
              <Input value={w.heroTitle} onChange={(e) => patch({ heroTitle: e.target.value })} />
            </Field>
            <Field label="Hero Subtitle">
              <Textarea value={w.heroSubtitle} onChange={(e) => patch({ heroSubtitle: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Primary CTA">
                <Input value={w.primaryCtaLabel} onChange={(e) => patch({ primaryCtaLabel: e.target.value })} />
              </Field>
              <Field label="Secondary CTA">
                <Input value={w.secondaryCtaLabel} onChange={(e) => patch({ secondaryCtaLabel: e.target.value })} />
              </Field>
            </div>
          </div>
        </SectionPanel>

        <SectionPanel title="Live Preview" description={`Last published: ${formatShortDate(w.publishedAt)}`}>
          <div className="rounded-xl bg-[#050609] border border-white/[0.08] overflow-hidden">
            {w.announcementEnabled && (
              <div className="bg-[#007fd4] text-white text-[11px] font-medium text-center py-1.5 px-3">
                {w.announcementBar}
              </div>
            )}
            <div className="px-6 py-14 text-center space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#38bdf8]">
                {w.heroEyebrow}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {w.heroTitle}
              </h2>
              <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                {w.heroSubtitle}
              </p>
              <div className="flex items-center justify-center gap-2.5 pt-2">
                <span className="h-9 px-4 rounded-lg bg-[#007fd4] text-white text-xs font-medium inline-flex items-center">
                  {w.primaryCtaLabel}
                </span>
                <span className="h-9 px-4 rounded-lg bg-white/[0.06] border border-white/[0.12] text-zinc-200 text-xs font-medium inline-flex items-center">
                  {w.secondaryCtaLabel}
                </span>
              </div>
            </div>
          </div>
        </SectionPanel>
      </div>
    </div>
  );
}

export function PagesContentView() {
  const { state, updateState, pushToast } = useAdminStore();
  const w = state.website;
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [saving, setSaving] = useState(false);

  const patch = (next: Partial<typeof w>) => {
    updateState((prev) => ({
      ...prev,
      website: { ...prev.website, ...next, hasUnpublishedChanges: true },
    }));
  };

  const addFaq = () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    patch({ faqs: [...w.faqs, { id: makeId("faq"), question: faqQ.trim(), answer: faqA.trim() }] });
    setFaqQ("");
    setFaqA("");
    pushToast("FAQ added", "success");
  };

  const saveContent = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactEmail: w.contactEmail,
          phone: w.contactPhone,
          address: w.contactAddress,
          instagramUrl: w.socialInstagram,
          youtubeUrl: w.socialYoutube,
          discordUrl: w.socialDiscord,
          socialTwitter: w.socialTwitter,
          footerTagline: w.footerTagline,
          aboutHeading: w.aboutHeading,
          aboutBody: w.aboutBody,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        pushToast(data.error || "Failed to save to database — changes kept locally only", "error");
        return;
      }

      updateState(
        (prev) => ({
          ...prev,
          website: {
            ...prev.website,
            publishedAt: new Date().toISOString().slice(0, 10),
            hasUnpublishedChanges: false,
          },
        }),
        { actor: state.settings.ownerName, action: "Saved Pages & Content", entity: "Footer & Contact", category: "CMS" }
      );
      pushToast("Saved and published live to Footer and landing page", "success");
    } catch {
      pushToast("Network error while saving content", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pages & Content"
        description="Manage About copy, studio contact info, social handles, footer text, and FAQs. Saving updates your live footer and landing page immediately."
        actions={
          <PrimaryButton onClick={() => void saveContent()} disabled={saving}>
            {saving ? "Saving..." : "Save Content"}
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionPanel title="About & Footer">
          <div className="space-y-4">
            <Field label="About Heading">
              <Input value={w.aboutHeading} onChange={(e) => patch({ aboutHeading: e.target.value })} />
            </Field>
            <Field label="About Body">
              <Textarea value={w.aboutBody} onChange={(e) => patch({ aboutBody: e.target.value })} />
            </Field>
            <Field label="Footer Tagline">
              <Input value={w.footerTagline} onChange={(e) => patch({ footerTagline: e.target.value })} />
            </Field>
          </div>
        </SectionPanel>

        <SectionPanel title="Contact & Socials">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Contact Email">
              <Input value={w.contactEmail} onChange={(e) => patch({ contactEmail: e.target.value })} />
            </Field>
            <Field label="Phone / WhatsApp">
              <Input value={w.contactPhone} onChange={(e) => patch({ contactPhone: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Studio Address">
                <Input value={w.contactAddress} onChange={(e) => patch({ contactAddress: e.target.value })} />
              </Field>
            </div>
            <Field label="Instagram URL">
              <Input value={w.socialInstagram} onChange={(e) => patch({ socialInstagram: e.target.value })} />
            </Field>
            <Field label="YouTube URL">
              <Input value={w.socialYoutube} onChange={(e) => patch({ socialYoutube: e.target.value })} />
            </Field>
            <Field label="Discord URL">
              <Input value={w.socialDiscord} onChange={(e) => patch({ socialDiscord: e.target.value })} />
            </Field>
            <Field label="X / Twitter URL">
              <Input value={w.socialTwitter} onChange={(e) => patch({ socialTwitter: e.target.value })} />
            </Field>
          </div>
        </SectionPanel>
      </div>

      <SectionPanel title="FAQs" description="Questions shown on service and booking pages">
        <div className="space-y-4">
          <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
            {w.faqs.map((faq) => (
              <div key={faq.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-white">{faq.question}</div>
                  <div className="text-xs text-zinc-400 mt-1">{faq.answer}</div>
                </div>
                <GhostButton
                  danger
                  onClick={() => patch({ faqs: w.faqs.filter((x) => x.id !== faq.id) })}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </GhostButton>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Input value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="New question" />
            <div className="flex gap-2">
              <Input value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Answer" />
              <PrimaryButton onClick={addFaq}>Add</PrimaryButton>
            </div>
          </div>
        </div>
      </SectionPanel>
    </div>
  );
}

export function BlogView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    category: "Editing Tips",
    author: state.settings.ownerName,
    excerpt: "",
    content: "",
    status: "Draft" as "Draft" | "Published",
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const slug =
      form.slug.trim() ||
      form.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    updateState(
      (prev) => ({
        ...prev,
        blog: [
          {
            id: makeId("blg"),
            ...form,
            slug,
            updatedAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.blog,
        ],
      }),
      { actor: state.settings.ownerName, action: "Saved blog post", entity: form.title.trim(), category: "CMS" }
    );
    pushToast("Article saved", "success");
    setOpen(false);
    setForm({ ...form, title: "", slug: "", excerpt: "", content: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blog & Articles"
        description="Publish editing tutorials, creator growth guides, and studio case studies."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Article
          </PrimaryButton>
        }
      />

      <SectionPanel noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                <th className="py-3 px-5 whitespace-nowrap">Title</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Author</th>
                <th className="py-3 px-4 whitespace-nowrap">Updated</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {state.blog.map((post) => (
                <tr key={post.id} className="hover:bg-white/[0.025]">
                  <td className="py-3 px-5">
                    <div className="font-medium text-white">{post.title}</div>
                    <div className="text-[11px] font-mono text-zinc-500">/blog/{post.slug}</div>
                  </td>
                  <td className="py-3 px-4 text-zinc-300">{post.category}</td>
                  <td className="py-3 px-4 text-zinc-300">{post.author}</td>
                  <td className="py-3 px-4 font-mono text-zinc-400">{formatShortDate(post.updatedAt)}</td>
                  <td className="py-3 px-4"><StatusLabel status={post.status} /></td>
                  <td className="py-3 px-5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <SecondaryButton
                        className="h-7 px-2.5 text-[11px]"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            blog: prev.blog.map((b) =>
                              b.id === post.id
                                ? { ...b, status: b.status === "Published" ? "Draft" : "Published" }
                                : b
                            ),
                          }))
                        }
                      >
                        {post.status === "Published" ? "Unpublish" : "Publish"}
                      </SecondaryButton>
                      <GhostButton
                        danger
                        onClick={() =>
                          updateState((prev) => ({ ...prev, blog: prev.blog.filter((b) => b.id !== post.id) }))
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </GhostButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionPanel>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Article"
        maxWidth="max-w-2xl"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>Save Article</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
          </div>
          <Field label="Slug">
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated" />
          </Field>
          <Field label="Category">
            <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </Field>
          <Field label="Author">
            <Input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "Draft" | "Published" })}>
              <option>Draft</option>
              <option>Published</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Excerpt">
              <Input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Article Body">
              <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="min-h-[140px]" />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ContactFormsView() {
  const { state, updateState, pushToast } = useAdminStore();

  const convertToLead = (c: ContactSubmissionRecord) => {
    updateState(
      (prev) => ({
        ...prev,
        contacts: prev.contacts.map((x) => (x.id === c.id ? { ...x, status: "Converted" } : x)),
        leads: [
          {
            id: makeId("ld"),
            name: c.name,
            instagram: "",
            email: c.email,
            whatsapp: "",
            youtube: "",
            category: "Creator",
            service: c.service,
            budget: Number(c.budget.replace(/[^\d]/g, "")) || 2500,
            source: "Website",
            notes: c.message,
            followUpDate: new Date().toISOString().slice(0, 10),
            status: "New",
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.leads,
        ],
      }),
      { actor: state.settings.ownerName, action: "Converted inquiry to lead", entity: c.name, category: "CRM" }
    );
    pushToast(`${c.name} moved to Leads`, "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contact Forms"
        description="Review incoming website inquiries, mark read, reply by email, or promote to CRM leads."
      />

      <div className="space-y-3.5">
        {state.contacts.map((c) => (
          <SectionPanel key={c.id}>
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">{c.name}</div>
                  <div className="text-[11px] text-zinc-400">
                    {c.email} · {c.service} · {c.budget} · <span className="font-mono">{formatShortDate(c.submittedAt)}</span>
                  </div>
                </div>
                <StatusLabel status={c.status} />
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">{c.message}</p>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                {c.status === "Unread" && (
                  <SecondaryButton
                    className="h-8 text-xs"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        contacts: prev.contacts.map((x) => (x.id === c.id ? { ...x, status: "Read" } : x)),
                      }))
                    }
                  >
                    Mark Read
                  </SecondaryButton>
                )}
                {c.status !== "Converted" && (
                  <PrimaryButton className="h-8 text-xs" onClick={() => convertToLead(c)}>
                    <UserPlus className="w-3.5 h-3.5" /> Convert to Lead
                  </PrimaryButton>
                )}
                <a
                  href={`mailto:${c.email}?subject=Re: OneFrame Studios — ${c.service}`}
                  className="inline-flex items-center h-8 px-3 rounded-lg bg-white/[0.05] border border-white/[0.1] text-xs text-zinc-200 hover:bg-white/[0.09]"
                >
                  Reply by Email
                </a>
              </div>
            </div>
          </SectionPanel>
        ))}
      </div>
    </div>
  );
}

export function SeoView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [fromPath, setFromPath] = useState("");
  const [toPath, setToPath] = useState("");
  const [newPath, setNewPath] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const addSeoPage = () => {
    const cleanPath = newPath.trim().startsWith("/") ? newPath.trim() : `/${newPath.trim()}`;
    if (!newPath.trim()) return;
    if (state.seo.some((s) => s.pagePath === cleanPath)) {
      pushToast(`SEO entry for ${cleanPath} already exists`, "error");
      return;
    }
    updateState(
      (prev) => ({
        ...prev,
        seo: [
          ...prev.seo,
          {
            id: makeId("seo"),
            pagePath: cleanPath,
            metaTitle: newTitle.trim() || `${cleanPath} – OneFrame Studios`,
            metaDescription: newDesc.trim() || "",
            keywords: "",
            robots: "index, follow",
            ogImage: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&q=80&w=1200",
            canonicalUrl: `https://oneframestudios.com${cleanPath === "/" ? "/" : cleanPath}`,
          },
        ],
      }),
      { actor: state.settings.ownerName, action: "Added SEO entry", entity: cleanPath, category: "CMS" }
    );
    setNewPath("");
    setNewTitle("");
    setNewDesc("");
    pushToast(`Added SEO metadata for ${cleanPath}`, "success");
  };

  const addRedirect = () => {
    if (!fromPath.trim() || !toPath.trim()) return;
    updateState((prev) => ({
      ...prev,
      redirects: [
        ...prev.redirects,
        { id: makeId("rdr"), fromPath: fromPath.trim(), toPath: toPath.trim(), type: 301, active: true },
      ],
    }));
    setFromPath("");
    setToPath("");
    pushToast("Redirect saved", "success");
  };

  const indexableCount = state.seo.filter((s) => s.robots.startsWith("index")).length;
  const completeCount = state.seo.filter(
    (s) => s.metaTitle.length >= 25 && s.metaDescription.length >= 80
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Search & Social"
        title="SEO Management"
        description="Manage meta titles, descriptions, keywords, robots directives, sitemap, and 301 redirects across every OneFrame Studios page."
        actions={
          <>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/[0.045] hover:bg-white/[0.085] border border-white/[0.1] text-zinc-200 text-xs font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" /> robots.txt
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/[0.045] hover:bg-white/[0.085] border border-white/[0.1] text-zinc-200 text-xs font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" /> sitemap.xml
            </a>
            <PrimaryButton onClick={() => pushToast("SEO settings saved", "success")}>
              Save SEO
            </PrimaryButton>
          </>
        }
      />

      {/* Base SEO Health Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Configured Pages</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">{state.seo.length}</div>
        </div>
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Indexable Pages</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-emerald-400 mt-1">{indexableCount}</div>
        </div>
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Meta Complete</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-[#38bdf8] mt-1">
            {completeCount}/{state.seo.length}
          </div>
        </div>
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Active Redirects</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
            {state.redirects.filter((r) => r.active).length}
          </div>
        </div>
      </div>

      {/* Add Page SEO */}
      <SectionPanel title="Add Page Metadata" description="Add SEO tags for a new public route.">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <Input
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder="/new-page"
            className="md:col-span-2 font-mono"
          />
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Meta title (30–60 chars)"
            className="md:col-span-4"
          />
          <Input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Meta description (120–160 chars)"
            className="md:col-span-4"
          />
          <PrimaryButton onClick={addSeoPage} className="md:col-span-2">
            <Plus className="w-3.5 h-3.5" /> Add Page
          </PrimaryButton>
        </div>
      </SectionPanel>

      {/* Page Metadata Editor with Live SERP Preview */}
      <SectionPanel title="Page Metadata & Search Preview" noPadding>
        <div className="divide-y divide-white/[0.06]">
          {state.seo.map((entry) => {
            const titleOk = entry.metaTitle.length >= 30 && entry.metaTitle.length <= 65;
            const descOk = entry.metaDescription.length >= 110 && entry.metaDescription.length <= 165;
            return (
              <div key={entry.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs text-[#38bdf8] font-medium">{entry.pagePath}</div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={entry.robots}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          seo: prev.seo.map((s) =>
                            s.id === entry.id ? { ...s, robots: e.target.value as typeof entry.robots } : s
                          ),
                        }))
                      }
                      className="w-40 h-8"
                    >
                      <option value="index, follow">index, follow</option>
                      <option value="noindex, nofollow">noindex, nofollow</option>
                    </Select>
                    <GhostButton
                      danger
                      title="Delete SEO entry"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          seo: prev.seo.filter((s) => s.id !== entry.id),
                        }))
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </GhostButton>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <Field
                    label="Meta Title"
                    hint={`${entry.metaTitle.length} chars (target 30–60)`}
                  >
                    <Input
                      value={entry.metaTitle}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          seo: prev.seo.map((s) => (s.id === entry.id ? { ...s, metaTitle: e.target.value } : s)),
                        }))
                      }
                      className={titleOk ? "border-emerald-500/25" : ""}
                    />
                  </Field>
                  <Field label="Keywords" hint="Comma-separated search terms">
                    <Input
                      value={entry.keywords}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          seo: prev.seo.map((s) => (s.id === entry.id ? { ...s, keywords: e.target.value } : s)),
                        }))
                      }
                      placeholder="video editing, color grading..."
                    />
                  </Field>
                  <div className="lg:col-span-2">
                    <Field
                      label="Meta Description"
                      hint={`${entry.metaDescription.length} chars (target 120–160)`}
                    >
                      <Textarea
                        value={entry.metaDescription}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            seo: prev.seo.map((s) =>
                              s.id === entry.id ? { ...s, metaDescription: e.target.value } : s
                            ),
                          }))
                        }
                        className={`min-h-[60px] ${descOk ? "border-emerald-500/25" : ""}`}
                      />
                    </Field>
                  </div>
                  <Field label="OpenGraph Image URL" hint="1200×630 recommended for social cards">
                    <Input
                      value={entry.ogImage ?? ""}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          seo: prev.seo.map((s) => (s.id === entry.id ? { ...s, ogImage: e.target.value } : s)),
                        }))
                      }
                      placeholder="https://oneframestudios.com/og-cover.jpg"
                    />
                  </Field>
                  <Field label="Canonical URL" hint="Preferred URL indexed by Google">
                    <Input
                      value={entry.canonicalUrl ?? ""}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          seo: prev.seo.map((s) => (s.id === entry.id ? { ...s, canonicalUrl: e.target.value } : s)),
                        }))
                      }
                      placeholder={`https://oneframestudios.com${entry.pagePath === "/" ? "/" : entry.pagePath}`}
                      className="font-mono"
                    />
                  </Field>
                </div>

                {/* Live Google SERP & Social Card Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
                  <div className="lg:col-span-3 rounded-lg bg-[#070A10] border border-white/[0.06] px-4 py-3 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-600 mb-1">
                      Google Search Preview
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 truncate">
                      {entry.canonicalUrl || `https://oneframestudios.com${entry.pagePath === "/" ? "" : entry.pagePath}`}
                    </div>
                    <div className="text-sm font-medium text-[#7cb7ff] truncate">
                      {entry.metaTitle || "Untitled Page"}
                    </div>
                    <div className="text-xs text-zinc-400 line-clamp-2">
                      {entry.metaDescription || "Add a meta description to improve search click-through rate."}
                    </div>
                  </div>
                  <div className="lg:col-span-2 rounded-lg bg-[#070A10] border border-white/[0.06] overflow-hidden flex items-center gap-3 p-2">
                    {entry.ogImage && isSafeHttpUrl(entry.ogImage) ? (
                      <img
                        src={entry.ogImage}
                        alt={entry.metaTitle || entry.pagePath}
                        className="w-24 h-16 rounded object-cover shrink-0 bg-zinc-900"
                      />
                    ) : (
                      <div className="w-24 h-16 rounded bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-[10px] text-zinc-500 shrink-0">
                        No OG
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-600">Social Card</div>
                      <div className="text-[11px] font-medium text-white truncate">
                        {entry.metaTitle || "Untitled Page"}
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate">oneframestudios.com</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionPanel>

      {/* URL Redirects */}
      <SectionPanel title="URL Redirects">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input value={fromPath} onChange={(e) => setFromPath(e.target.value)} placeholder="/old-slug" className="w-48 font-mono" />
            <Input value={toPath} onChange={(e) => setToPath(e.target.value)} placeholder="/new-destination" className="w-48 font-mono" />
            <PrimaryButton onClick={addRedirect}>Add 301 Redirect</PrimaryButton>
          </div>
          {state.redirects.length === 0 ? (
            <div className="text-xs text-zinc-500 py-2">No redirects configured yet.</div>
          ) : (
            <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
              {state.redirects.map((r) => (
                <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="font-mono text-zinc-200">
                    {r.fromPath} <span className="text-zinc-500">→</span> {r.toPath}{" "}
                    <span className="text-zinc-500 ml-2">({r.type})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={r.active}
                      onChange={(next) =>
                        updateState((prev) => ({
                          ...prev,
                          redirects: prev.redirects.map((x) => (x.id === r.id ? { ...x, active: next } : x)),
                        }))
                      }
                    />
                    <GhostButton
                      danger
                      onClick={() =>
                        updateState((prev) => ({ ...prev, redirects: prev.redirects.filter((x) => x.id !== r.id) }))
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </GhostButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionPanel>
    </div>
  );
}
