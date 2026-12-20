"use client";

import React, { useState } from "react";
import { Plus, Trash2, Edit3, Star } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { PackageRecord, ServiceRecord } from "@/lib/admin/types";
import { formatINR, makeId } from "@/lib/admin/format";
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

export function ServicesView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceRecord | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "Video Editing" as ServiceRecord["category"],
    description: "",
    priceMin: 250,
    priceMax: 300,
    pricingType: "Fixed" as ServiceRecord["pricingType"],
    unitLabel: "per short",
    deliveryTime: "48 hours",
    revisions: 2,
    addOns: "",
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      category: "Video Editing",
      description: "",
      priceMin: 250,
      priceMax: 300,
      pricingType: "Fixed",
      unitLabel: "per video",
      deliveryTime: "48 hours",
      revisions: 2,
      addOns: "",
    });
    setOpen(true);
  };

  const openEdit = (svc: ServiceRecord) => {
    setEditing(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      description: svc.description,
      priceMin: svc.priceMin,
      priceMax: svc.priceMax,
      pricingType: svc.pricingType,
      unitLabel: svc.unitLabel,
      deliveryTime: svc.deliveryTime,
      revisions: svc.revisions,
      addOns: svc.addOns.join(", "),
    });
    setOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const addOns = form.addOns
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (editing) {
      updateState(
        (prev) => ({
          ...prev,
          services: prev.services.map((s) =>
            s.id === editing.id ? { ...editing, ...form, addOns } : s
          ),
        }),
        { actor: state.settings.ownerName, action: "Updated service", entity: form.name, category: "CMS" }
      );
      pushToast(`Updated ${form.name}`, "success");
    } else {
      updateState(
        (prev) => ({
          ...prev,
          services: [
            ...prev.services,
            {
              id: makeId("svc"),
              ...form,
              addOns,
              featured: false,
              enabled: true,
              displayOrder: prev.services.length + 1,
            },
          ],
        }),
        { actor: state.settings.ownerName, action: "Added service", entity: form.name, category: "CMS" }
      );
      pushToast(`Added ${form.name}`, "success");
    }
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="Configure OneFrame Studios service catalog, pricing ranges, turnaround times, and add-ons."
        actions={
          <PrimaryButton onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" /> Add Service
          </PrimaryButton>
        }
      />

      <SectionPanel noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                <th className="py-3 px-5 whitespace-nowrap">Service</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Pricing</th>
                <th className="py-3 px-4 whitespace-nowrap">Delivery</th>
                <th className="py-3 px-4 whitespace-nowrap">Revisions</th>
                <th className="py-3 px-4 whitespace-nowrap">Enabled</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {state.services.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.025]">
                  <td className="py-3 px-5">
                    <div className="font-medium text-white flex items-center gap-1.5">
                      {s.name}
                      {s.featured && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
                    </div>
                    <div className="text-[11px] text-zinc-500 max-w-md truncate mt-0.5">{s.description}</div>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{s.category}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">
                    {s.priceMin === s.priceMax
                      ? formatINR(s.priceMin)
                      : `${formatINR(s.priceMin)}–${formatINR(s.priceMax)}`}
                    <span className="text-zinc-500 font-sans ml-1">{s.unitLabel}</span>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{s.deliveryTime}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-zinc-300 whitespace-nowrap">{s.revisions}</td>
                  <td className="py-3 px-4">
                    <Switch
                      checked={s.enabled}
                      onChange={(next) =>
                        updateState((prev) => ({
                          ...prev,
                          services: prev.services.map((x) => (x.id === s.id ? { ...x, enabled: next } : x)),
                        }))
                      }
                    />
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center justify-end gap-1">
                      <GhostButton
                        title="Toggle Featured"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            services: prev.services.map((x) => (x.id === s.id ? { ...x, featured: !x.featured } : x)),
                          }))
                        }
                      >
                        <Star className={`w-3.5 h-3.5 ${s.featured ? "text-amber-400 fill-amber-400" : ""}`} />
                      </GhostButton>
                      <GhostButton onClick={() => openEdit(s)}>
                        <Edit3 className="w-3.5 h-3.5" />
                      </GhostButton>
                      <GhostButton
                        danger
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            services: prev.services.filter((x) => x.id !== s.id),
                          }))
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
        title={editing ? "Edit Service" : "Add Service"}
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>Save Service</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Service Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ServiceRecord["category"] })}>
              <option>Video Editing</option>
              <option>Design</option>
              <option>Bundles</option>
              <option>Branding</option>
            </Select>
          </Field>
          <Field label="Min Price (₹)">
            <Input type="number" value={form.priceMin} onChange={(e) => setForm({ ...form, priceMin: Number(e.target.value) })} />
          </Field>
          <Field label="Max Price (₹)">
            <Input type="number" value={form.priceMax} onChange={(e) => setForm({ ...form, priceMax: Number(e.target.value) })} />
          </Field>
          <Field label="Unit Label">
            <Input value={form.unitLabel} onChange={(e) => setForm({ ...form, unitLabel: e.target.value })} placeholder="per short / per 5 min" />
          </Field>
          <Field label="Delivery Time">
            <Input value={form.deliveryTime} onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })} />
          </Field>
          <Field label="Pricing Type">
            <Select value={form.pricingType} onChange={(e) => setForm({ ...form, pricingType: e.target.value as ServiceRecord["pricingType"] })}>
              <option>Fixed</option>
              <option>Per Minute</option>
              <option>Hourly</option>
              <option>Custom</option>
            </Select>
          </Field>
          <Field label="Included Revisions">
            <Input type="number" value={form.revisions} onChange={(e) => setForm({ ...form, revisions: Number(e.target.value) })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Add-ons (comma-separated)">
              <Input value={form.addOns} onChange={(e) => setForm({ ...form, addOns: e.target.value })} placeholder="Rush 12h (+₹200), Source file (+₹150)" />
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
  const [form, setForm] = useState({
    name: "",
    serviceGroup: "Shorts Packages",
    quantity: 10,
    unitPrice: 260,
    discountPercent: 10,
    includedServices: "",
    bonusFeatures: "",
    expiresAt: "2027-03-31",
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const totalPrice = form.quantity * form.unitPrice;
    const item: PackageRecord = {
      id: makeId("pkg"),
      name: form.name.trim(),
      serviceGroup: form.serviceGroup,
      quantity: Number(form.quantity),
      unitPrice: Number(form.unitPrice),
      totalPrice,
      discountPercent: Number(form.discountPercent),
      includedServices: form.includedServices.split(",").map((s) => s.trim()).filter(Boolean),
      bonusFeatures: form.bonusFeatures.split(",").map((s) => s.trim()).filter(Boolean),
      expiresAt: form.expiresAt,
      featured: false,
      active: true,
    };
    updateState(
      (prev) => ({ ...prev, packages: [...prev.packages, item] }),
      { actor: state.settings.ownerName, action: "Created package", entity: item.name, category: "CMS" }
    );
    pushToast(`Created ${item.name}`, "success");
    setOpen(false);
    setForm({ ...form, name: "", includedServices: "", bonusFeatures: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Packages & Pricing"
        description="Bundle Shorts, thumbnails, and channel retainers with clear per-unit pricing."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Package
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {state.packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`rounded-xl bg-[#10131A]/80 backdrop-blur-xl border p-5 flex flex-col gap-4 ${
              pkg.featured ? "border-[#007fd4]/50" : "border-white/[0.08]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-zinc-400">{pkg.serviceGroup}</div>
                <div className="text-base font-semibold text-white mt-0.5">{pkg.name}</div>
              </div>
              <Switch
                checked={pkg.active}
                onChange={(next) =>
                  updateState((prev) => ({
                    ...prev,
                    packages: prev.packages.map((x) => (x.id === pkg.id ? { ...x, active: next } : x)),
                  }))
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
              <span>{pkg.featured ? "Featured bundle" : "Standard"}</span>
              <GhostButton
                danger
                onClick={() =>
                  updateState((prev) => ({ ...prev, packages: prev.packages.filter((x) => x.id !== pkg.id) }))
                }
              >
                <Trash2 className="w-3.5 h-3.5" />
              </GhostButton>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Package Bundle"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>Save Package</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Package Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Creator Retainer" />
          </Field>
          <Field label="Group">
            <Input value={form.serviceGroup} onChange={(e) => setForm({ ...form, serviceGroup: e.target.value })} />
          </Field>
          <Field label="Quantity">
            <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
          </Field>
          <Field label="Unit Price (₹)">
            <Input type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} />
          </Field>
          <Field label="Discount (%)">
            <Input type="number" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} />
          </Field>
          <Field label="Valid Until">
            <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Included Services (comma-separated)">
              <Input value={form.includedServices} onChange={(e) => setForm({ ...form, includedServices: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Bonus Features (comma-separated)">
              <Input value={form.bonusFeatures} onChange={(e) => setForm({ ...form, bonusFeatures: e.target.value })} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
