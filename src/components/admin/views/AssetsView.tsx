"use client";

import React, { useMemo, useState } from "react";
import { Upload, Folder, Trash2, ExternalLink } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { AssetCategory, MediaAssetRecord } from "@/lib/admin/types";
import { formatShortDate, makeId } from "@/lib/admin/format";
import {
  PageHeader,
  SearchInput,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  Modal,
  Field,
  Input,
  Select,
  ProgressBar,
} from "../ui";

const ASSET_CATEGORIES: AssetCategory[] = [
  "Client Footage",
  "Raw Project Files",
  "Edited Videos",
  "Thumbnails",
  "Graphics",
  "Logos",
  "Brand Assets",
  "Final Deliveries",
  "Contracts & Documents",
];

export function AssetsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [cat, setCat] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "Client Footage" as AssetCategory,
    projectId: state.projects[0]?.id ?? "",
    sizeMB: 240,
    format: "MP4",
    url: "",
    access: "Client Shared" as MediaAssetRecord["access"],
  });

  const projectCode = (id: string) => state.projects.find((p) => p.id === id)?.code ?? "Studio";

  const totalMB = useMemo(() => state.assets.reduce((s, a) => s + a.sizeMB, 0), [state.assets]);
  const quotaMB = 50000;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.assets.filter((a) => {
      if (cat !== "All" && a.category !== cat) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.format.toLowerCase().includes(q);
    });
  }, [state.assets, cat, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    updateState(
      (prev) => ({
        ...prev,
        assets: [
          {
            id: makeId("ast"),
            ...form,
            name: form.name.trim(),
            sizeMB: Number(form.sizeMB) || 0,
            version: 1,
            uploadedBy: prev.settings.ownerName,
            uploadedAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.assets,
        ],
      }),
      { actor: state.settings.ownerName, action: "Logged asset", entity: form.name.trim(), category: "Project" }
    );
    pushToast("Asset entry added", "success");
    setOpen(false);
    setForm({ ...form, name: "", url: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assets & Files"
        description="Organize raw footage, project files, thumbnails, final deliveries, and client contracts."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Upload className="w-3.5 h-3.5" /> Add Asset Link
          </PrimaryButton>
        }
      />

      {/* Storage bar */}
      <div className="rounded-xl bg-[#10131A]/80 border border-white/[0.08] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-white">Studio Storage Usage</div>
          <div className="text-[11px] text-zinc-400 font-mono mt-0.5 tabular-nums">
            {(totalMB / 1024).toFixed(2)} GB tracked across {state.assets.length} files (50 GB reference quota)
          </div>
        </div>
        <div className="w-full sm:w-64">
          <ProgressBar value={(totalMB / quotaMB) * 100} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Category sidebar */}
        <SectionPanel title="Folders" noPadding>
          <div className="p-2 space-y-0.5">
            {["All", ...ASSET_CATEGORIES].map((c) => {
              const count = c === "All" ? state.assets.length : state.assets.filter((a) => a.category === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                    cat === c
                      ? "bg-[#007fd4]/15 text-white border border-[#007fd4]/30"
                      : "text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Folder className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                    <span className="truncate">{c}</span>
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </SectionPanel>

        <div className="lg:col-span-3 space-y-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search filename or format..."
            className="w-full sm:w-80"
          />

          <SectionPanel noPadding>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                    <th className="py-3 px-5 whitespace-nowrap">File</th>
                    <th className="py-3 px-4 whitespace-nowrap">Project</th>
                    <th className="py-3 px-4 whitespace-nowrap">Size</th>
                    <th className="py-3 px-4 whitespace-nowrap">Version</th>
                    <th className="py-3 px-4 whitespace-nowrap">Access</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-white/[0.025]">
                      <td className="py-3 px-5">
                        <div className="font-medium text-white">{a.name}</div>
                        <div className="text-[11px] text-zinc-500">
                          {a.category} · {a.format} · {formatShortDate(a.uploadedAt)}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-300 whitespace-nowrap">{projectCode(a.projectId)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                        {a.sizeMB >= 1024 ? `${(a.sizeMB / 1024).toFixed(1)} GB` : `${a.sizeMB} MB`}
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-400">v{a.version}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={a.access}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              assets: prev.assets.map((x) =>
                                x.id === a.id ? { ...x, access: e.target.value as MediaAssetRecord["access"] } : x
                              ),
                            }))
                          }
                          className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
                        >
                          <option value="Internal" className="bg-[#0D1017]">Internal</option>
                          <option value="Client Shared" className="bg-[#0D1017]">Client Shared</option>
                          <option value="Public" className="bg-[#0D1017]">Public</option>
                        </select>
                        <div className="mt-0.5"><StatusLabel status={a.access} /></div>
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1">
                          {a.url && (
                            <a
                              href={a.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <GhostButton
                            danger
                            onClick={() =>
                              updateState((prev) => ({ ...prev, assets: prev.assets.filter((x) => x.id !== a.id) }))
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
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Asset Entry"
        description="Log a Google Drive, Frame.io, or R2 file link into the studio library."
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleAdd}>Save Asset</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="File Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="BGMI_Short_04_Final.mp4" />
            </Field>
          </div>
          <Field label="Folder">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AssetCategory })}>
              {ASSET_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Project">
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Format">
            <Input value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} />
          </Field>
          <Field label="Size (MB)">
            <Input type="number" value={form.sizeMB} onChange={(e) => setForm({ ...form, sizeMB: Number(e.target.value) })} />
          </Field>
          <Field label="Access Level">
            <Select value={form.access} onChange={(e) => setForm({ ...form, access: e.target.value as MediaAssetRecord["access"] })}>
              <option>Internal</option>
              <option>Client Shared</option>
              <option>Public</option>
            </Select>
          </Field>
          <Field label="Cloud Link">
            <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
