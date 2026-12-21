"use client";

import React, { useState } from "react";
import { Plus, Trash2, Edit3, Star, ArrowUp, ArrowDown, ExternalLink, RotateCcw } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { PackageRecord, ServiceRecord } from "@/lib/admin/types";
import { formatINR, makeId } from "@/lib/admin/format";
import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  PUBLIC_SERVICE_CATEGORIES,
  formatServicePriceRange,
} from "@/lib/services-catalog-defaults";
import {
  PageHeader,
  SectionPanel,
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

async function persistCatalog(payload: {
  services?: ServiceRecord[];
  packages?: PackageRecord[];
}): Promise<{ ok: boolean; error?: string; services?: ServiceRecord[]; packages?: PackageRecord[] }> {
  try {
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      services?: ServiceRecord[];
      packages?: PackageRecord[];
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || `Request failed (${res.status})` };
    }
    return { ok: true, services: data.services, packages: data.packages };
  } catch {
    return { ok: false, error: "Network error while saving to server" };
  }
}

function parseDeliverables(raw: string): string[] {
  const lines = raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (lines.length > 1) return lines;
  return raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ServicesView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<ServiceRecord | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "Video Editing" as ServiceRecord["category"],
    contactService: "gaming",
    description: "",
    priceMin: 550,
    priceMax: 850,
    pricingType: "Fixed" as ServiceRecord["pricingType"],
    unitLabel: "per 5 min",
    deliveryTime: "48–72 hours",
    revisions: 2,
    deliverablesText: "",
  });

  const orderedServices = [...state.services].sort((a, b) => a.displayOrder - b.displayOrder);

  const commitServices = async (
    nextServices: ServiceRecord[],
    logAction: string,
    entity: string,
    successMsg: string
  ): Promise<boolean> => {
    const previous = state.services;
    const normalized = nextServices.map((s, idx) => ({ ...s, displayOrder: idx + 1 }));
    setSaving(true);
    updateState((prev) => ({ ...prev, services: normalized }));
    const res = await persistCatalog({ services: normalized });
    setSaving(false);
    if (!res.ok) {
      updateState((prev) => ({ ...prev, services: previous }));
      pushToast(res.error || "Could not save services to database", "error");
      return false;
    }
    updateState(
      (prev) => ({ ...prev, services: res.services ?? normalized }),
      { actor: state.settings.ownerName, action: logAction, entity, category: "CMS" }
    );
    pushToast(successMsg, "success");
    return true;
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      category: "Video Editing",
      contactService: "",
      description: "",
      priceMin: 500,
      priceMax: 1000,
      pricingType: "Fixed",
      unitLabel: "per video",
      deliveryTime: "48 hours",
      revisions: 2,
      deliverablesText: "",
    });
    setOpen(true);
  };

  const openEdit = (svc: ServiceRecord) => {
    setEditing(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      contactService: svc.contactService ?? "",
      description: svc.description,
      priceMin: svc.priceMin,
      priceMax: svc.priceMax,
      pricingType: svc.pricingType,
      unitLabel: svc.unitLabel,
      deliveryTime: svc.deliveryTime,
      revisions: svc.revisions,
      deliverablesText: svc.addOns.join("\n"),
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || saving) return;
    const min = Math.max(0, Number(form.priceMin) || 0);
    const max = Math.max(min, Number(form.priceMax) || min);
    const addOns = parseDeliverables(form.deliverablesText);
    const cleanSlug = form.contactService.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "") || undefined;

    const basePayload = {
      name: form.name.trim(),
      category: form.category,
      contactService: cleanSlug,
      description: form.description.trim(),
      priceMin: min,
      priceMax: max,
      pricingType: form.pricingType,
      unitLabel: form.unitLabel.trim() || "per project",
      deliveryTime: form.deliveryTime.trim() || "48–72 hours",
      revisions: Math.max(0, Number(form.revisions) || 0),
      addOns,
    };

    const next = editing
      ? orderedServices.map((s) => (s.id === editing.id ? { ...editing, ...basePayload } : s))
      : [
          ...orderedServices,
          {
            id: makeId("svc"),
            ...basePayload,
            featured: false,
            enabled: true,
            displayOrder: orderedServices.length + 1,
          },
        ];

    const saved = await commitServices(
      next,
      editing ? "Updated service" : "Added service",
      basePayload.name,
      editing ? `Saved "${basePayload.name}" to live /services` : `Added "${basePayload.name}" to live /services`
    );
    if (saved) setOpen(false);
  };

  const moveService = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedServices.length || saving) return;
    const next = [...orderedServices];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await commitServices(next, "Reordered services", moved.name, "Updated service display order");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="Manage the live packages, pricing, turnaround times, and deliverables shown on /services."
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/services"
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View /services</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {orderedServices.length === 0 && (
              <SecondaryButton
                disabled={saving}
                onClick={() =>
                  void commitServices(
                    DEFAULT_SERVICES,
                    "Restored default services",
                    "Services catalog",
                    "Restored default services catalog"
                  )
                }
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Defaults
              </SecondaryButton>
            )}
            <PrimaryButton onClick={openCreate} disabled={saving}>
              <Plus className="w-3.5 h-3.5" /> Add Service
            </PrimaryButton>
          </div>
        }
      />

      <SectionPanel noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                <th className="py-3 px-4 whitespace-nowrap w-16">Order</th>
                <th className="py-3 px-4 whitespace-nowrap">Service</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Pricing</th>
                <th className="py-3 px-4 whitespace-nowrap">Delivery</th>
                <th className="py-3 px-4 whitespace-nowrap">Revisions</th>
                <th className="py-3 px-4 whitespace-nowrap">Live</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {orderedServices.map((s, idx) => (
                <tr key={s.id} className="hover:bg-white/[0.025]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-0.5">
                      <GhostButton
                        title="Move up"
                        disabled={idx === 0 || saving}
                        onClick={() => void moveService(idx, -1)}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </GhostButton>
                      <GhostButton
                        title="Move down"
                        disabled={idx === orderedServices.length - 1 || saving}
                        onClick={() => void moveService(idx, 1)}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </GhostButton>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-white flex items-center gap-1.5">
                      {s.name}
                      {s.featured && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
                    </div>
                    <div className="text-[11px] text-zinc-500 max-w-md truncate mt-0.5">{s.description}</div>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{s.category}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">
                    {formatServicePriceRange(s)}
                    <span className="text-zinc-500 font-sans ml-1">{s.unitLabel}</span>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{s.deliveryTime}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-zinc-300 whitespace-nowrap">{s.revisions}</td>
                  <td className="py-3 px-4">
                    <Switch
                      checked={s.enabled}
                      onChange={(next) =>
                        void commitServices(
                          orderedServices.map((x) => (x.id === s.id ? { ...x, enabled: next } : x)),
                          next ? "Enabled service" : "Hidden service",
                          s.name,
                          next ? `${s.name} is now visible on /services` : `${s.name} hidden from /services`
                        )
                      }
                    />
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center justify-end gap-1">
                      <GhostButton
                        title="Toggle Featured"
                        disabled={saving}
                        onClick={() =>
                          void commitServices(
                            orderedServices.map((x) => (x.id === s.id ? { ...x, featured: !x.featured } : x)),
                            "Toggled featured service",
                            s.name,
                            `${s.name} featured state updated`
                          )
                        }
                      >
                        <Star className={`w-3.5 h-3.5 ${s.featured ? "text-amber-400 fill-amber-400" : ""}`} />
                      </GhostButton>
                      <GhostButton title="Edit service" onClick={() => openEdit(s)}>
                        <Edit3 className="w-3.5 h-3.5" />
                      </GhostButton>
                      <GhostButton
                        danger
                        title="Delete service"
                        disabled={saving}
                        onClick={() =>
                          void commitServices(
                            orderedServices.filter((x) => x.id !== s.id),
                            "Deleted service",
                            s.name,
                            `Removed "${s.name}" from /services`
                          )
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </GhostButton>
                    </div>
                  </td>
                </tr>
              ))}
              {orderedServices.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 px-5 text-center text-zinc-500 text-xs">
                    No services configured. Add a service or restore defaults.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionPanel>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Service" : "Add Service"}
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save to Live Site"}
            </PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Service Name" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="YouTube & Gaming Edits"
            />
          </Field>
          <Field label="Category (matches /services tabs)">
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as ServiceRecord["category"] })}
            >
              {PUBLIC_SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Min Price (₹)">
            <Input
              type="number"
              min={0}
              value={form.priceMin}
              onChange={(e) => setForm({ ...form, priceMin: Number(e.target.value) })}
            />
          </Field>
          <Field label="Max Price (₹)">
            <Input
              type="number"
              min={0}
              value={form.priceMax}
              onChange={(e) => setForm({ ...form, priceMax: Number(e.target.value) })}
            />
          </Field>
          <Field label="Unit Label">
            <Input
              value={form.unitLabel}
              onChange={(e) => setForm({ ...form, unitLabel: e.target.value })}
              placeholder="per clip / per 5 min"
            />
          </Field>
          <Field label="Delivery Time">
            <Input
              value={form.deliveryTime}
              onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })}
              placeholder="24–48 hours"
            />
          </Field>
          <Field label="Pricing Type">
            <Select
              value={form.pricingType}
              onChange={(e) => setForm({ ...form, pricingType: e.target.value as ServiceRecord["pricingType"] })}
            >
              <option value="Fixed">Fixed</option>
              <option value="Per Minute">Per Minute</option>
              <option value="Hourly">Hourly</option>
              <option value="Custom">Custom (shows &quot;From ₹…&quot;)</option>
            </Select>
          </Field>
          <Field label="Included Revisions">
            <Input
              type="number"
              min={0}
              max={50}
              value={form.revisions}
              onChange={(e) => setForm({ ...form, revisions: Number(e.target.value) })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Booking Pre-fill Slug (optional)">
              <Input
                value={form.contactService}
                onChange={(e) => setForm({ ...form, contactService: e.target.value })}
                placeholder="gaming, shorts, cinematic, color-vfx, motion, branding"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description">
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Deliverables & Checklist Items (one per line)">
              <Textarea
                rows={4}
                value={form.deliverablesText}
                onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
                placeholder={"9:16 framing & hook restructuring\nCustom styled kinetic subtitles\nTrending SFX & music sync"}
              />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function PackagesView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<PackageRecord | null>(null);
  const [form, setForm] = useState({
    name: "",
    serviceGroup: "Shorts Packages",
    quantity: 10,
    unitPrice: 260,
    discountPercent: 10,
    cadence: "",
    includedServices: "",
    bonusFeatures: "",
    expiresAt: "2027-03-31",
    featured: false,
  });

  const commitPackages = async (
    nextPackages: PackageRecord[],
    logAction: string,
    entity: string,
    successMsg: string
  ): Promise<boolean> => {
    const previous = state.packages;
    setSaving(true);
    updateState((prev) => ({ ...prev, packages: nextPackages }));
    const res = await persistCatalog({ packages: nextPackages });
    setSaving(false);
    if (!res.ok) {
      updateState((prev) => ({ ...prev, packages: previous }));
      pushToast(res.error || "Could not save packages to database", "error");
      return false;
    }
    updateState(
      (prev) => ({ ...prev, packages: res.packages ?? nextPackages }),
      { actor: state.settings.ownerName, action: logAction, entity, category: "CMS" }
    );
    pushToast(successMsg, "success");
    return true;
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      serviceGroup: "Shorts Packages",
      quantity: 10,
      unitPrice: 260,
      discountPercent: 10,
      cadence: "Flexible monthly delivery",
      includedServices: "",
      bonusFeatures: "",
      expiresAt: "2027-03-31",
      featured: false,
    });
    setOpen(true);
  };

  const openEdit = (pkg: PackageRecord) => {
    setEditing(pkg);
    setForm({
      name: pkg.name,
      serviceGroup: pkg.serviceGroup,
      quantity: pkg.quantity,
      unitPrice: pkg.unitPrice,
      discountPercent: pkg.discountPercent,
      cadence: pkg.cadence ?? "",
      includedServices: pkg.includedServices.join(", "),
      bonusFeatures: pkg.bonusFeatures.join(", "),
      expiresAt: pkg.expiresAt,
      featured: pkg.featured,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || saving) return;
    const quantity = Math.max(1, Number(form.quantity) || 1);
    const unitPrice = Math.max(0, Number(form.unitPrice) || 0);
    const totalPrice = quantity * unitPrice;
    const item: PackageRecord = {
      id: editing ? editing.id : makeId("pkg"),
      name: form.name.trim(),
      serviceGroup: form.serviceGroup.trim() || "Shorts Packages",
      quantity,
      unitPrice,
      totalPrice,
      discountPercent: Math.max(0, Math.min(99, Number(form.discountPercent) || 0)),
      cadence: form.cadence.trim() || undefined,
      includedServices: form.includedServices.split(",").map((s) => s.trim()).filter(Boolean),
      bonusFeatures: form.bonusFeatures.split(",").map((s) => s.trim()).filter(Boolean),
      expiresAt: form.expiresAt,
      featured: form.featured,
      active: editing ? editing.active : true,
    };

    const next = editing
      ? state.packages.map((p) => (p.id === editing.id ? item : p))
      : [...state.packages, item];

    const saved = await commitPackages(
      next,
      editing ? "Updated package" : "Created package",
      item.name,
      editing ? `Saved "${item.name}" to live /services` : `Created "${item.name}" on live /services`
    );
    if (saved) setOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Packages & Pricing"
        description="Manage the Shorts & Reels bundles shown on /services with instant database sync."
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/services"
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View /services</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {state.packages.length === 0 && (
              <SecondaryButton
                disabled={saving}
                onClick={() =>
                  void commitPackages(
                    DEFAULT_PACKAGES,
                    "Restored default packages",
                    "Packages catalog",
                    "Restored default Shorts bundles"
                  )
                }
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Defaults
              </SecondaryButton>
            )}
            <PrimaryButton onClick={openCreate} disabled={saving}>
              <Plus className="w-3.5 h-3.5" /> New Package
            </PrimaryButton>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {state.packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`rounded-xl bg-[#10131A]/80 backdrop-blur-xl border p-5 flex flex-col gap-4 ${
              pkg.featured ? "border-[#007fd4]/60" : "border-white/[0.08]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-zinc-400">{pkg.serviceGroup}</div>
                <div className="text-base font-semibold text-white mt-0.5 flex items-center gap-1.5">
                  {pkg.name}
                  {pkg.featured && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
                </div>
              </div>
              <Switch
                checked={pkg.active}
                onChange={(next) =>
                  void commitPackages(
                    state.packages.map((x) => (x.id === pkg.id ? { ...x, active: next } : x)),
                    next ? "Enabled package" : "Hidden package",
                    pkg.name,
                    next ? `${pkg.name} is now live on /services` : `${pkg.name} hidden from /services`
                  )
                }
              />
            </div>

            <div>
              <div className="text-2xl font-mono font-semibold text-white tabular-nums">
                {formatINR(pkg.totalPrice)}
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                {pkg.quantity} × {formatINR(pkg.unitPrice)} · Save {pkg.discountPercent}%
              </div>
              {pkg.cadence && <div className="text-[11px] text-zinc-400 mt-1.5">{pkg.cadence}</div>}
            </div>

            <div className="space-y-1.5 text-xs text-zinc-300 border-t border-white/[0.06] pt-3 flex-1">
              {pkg.includedServices.map((inc, i) => (
                <div key={i}>• {inc}</div>
              ))}
              {pkg.bonusFeatures.map((b, i) => (
                <div key={i} className="text-[#38bdf8]">+ {b}</div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-zinc-500">
              <span>{pkg.featured ? "Recommended" : "Standard"}</span>
              <div className="flex items-center gap-1">
                <GhostButton
                  title="Toggle Recommended"
                  disabled={saving}
                  onClick={() =>
                    void commitPackages(
                      state.packages.map((x) => (x.id === pkg.id ? { ...x, featured: !x.featured } : x)),
                      "Toggled recommended package",
                      pkg.name,
                      `${pkg.name} recommendation updated`
                    )
                  }
                >
                  <Star className={`w-3.5 h-3.5 ${pkg.featured ? "text-amber-400 fill-amber-400" : ""}`} />
                </GhostButton>
                <GhostButton title="Edit package" onClick={() => openEdit(pkg)}>
                  <Edit3 className="w-3.5 h-3.5" />
                </GhostButton>
                <GhostButton
                  danger
                  title="Delete package"
                  disabled={saving}
                  onClick={() =>
                    void commitPackages(
                      state.packages.filter((x) => x.id !== pkg.id),
                      "Deleted package",
                      pkg.name,
                      `Deleted "${pkg.name}" from /services`
                    )
                  }
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </GhostButton>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Package Bundle" : "New Package Bundle"}
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save to Live Site"}
            </PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Package Name" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Creator Retainer"
            />
          </Field>
          <Field label="Group">
            <Input
              value={form.serviceGroup}
              onChange={(e) => setForm({ ...form, serviceGroup: e.target.value })}
            />
          </Field>
          <Field label="Quantity (clips)">
            <Input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
            />
          </Field>
          <Field label="Price per Clip (₹)">
            <Input
              type="number"
              min={0}
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
            />
          </Field>
          <Field label="Discount (%)">
            <Input
              type="number"
              min={0}
              max={99}
              value={form.discountPercent}
              onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })}
            />
          </Field>
          <Field label="Valid Until">
            <Input
              type="date"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Cadence / Short Subtitle (shown on /services)">
              <Input
                value={form.cadence}
                onChange={(e) => setForm({ ...form, cadence: e.target.value })}
                placeholder="Daily reach with queue priority"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Included Services (comma-separated)">
              <Input
                value={form.includedServices}
                onChange={(e) => setForm({ ...form, includedServices: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Bonus Features (comma-separated)">
              <Input
                value={form.bonusFeatures}
                onChange={(e) => setForm({ ...form, bonusFeatures: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex items-center justify-between pt-1">
            <span className="text-xs text-zinc-300">Highlight as &quot;Recommended&quot;</span>
            <Switch
              checked={form.featured}
              onChange={(checked) => setForm({ ...form, featured: checked })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
