"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatINR } from "@/lib/admin/format";

function DarkTooltip({
  active,
  payload,
  label,
  currency = false,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
  currency?: boolean;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-[#0A0E16]/95 border border-white/[0.14] px-3.5 py-2.5 shadow-2xl backdrop-blur-xl text-xs min-w-[160px]">
      <div className="text-zinc-400 font-medium pb-1.5 mb-1.5 border-b border-white/[0.07]">
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-zinc-300 flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color ?? "#007fd4" }}
              />
              {entry.name}
            </span>
            <span className="font-mono tabular-nums text-white font-semibold">
              {currency ? formatINR(Number(entry.value ?? 0)) : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RevenueAreaChart({
  data,
  height = 260,
}: {
  data: { label: string; revenue: number; profit: number }[];
  height?: number;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-5 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 rounded-full bg-[#007fd4]" />
          Revenue
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 rounded-full bg-emerald-400" />
          Net profit
        </span>
      </div>
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="ofRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#007fd4" stopOpacity={0.34} />
                <stop offset="65%" stopColor="#007fd4" stopOpacity={0.07} />
                <stop offset="100%" stopColor="#007fd4" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="ofProfGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.26} />
                <stop offset="70%" stopColor="#10b981" stopOpacity={0.05} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.055)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#52525b"
              tick={{ fill: "#8b92a1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              dy={6}
            />
            <YAxis
              stroke="#52525b"
              tick={{ fill: "#8b92a1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
              width={54}
            />
            <Tooltip
              content={<DarkTooltip currency />}
              cursor={{ stroke: "rgba(255,255,255,0.14)", strokeDasharray: "3 3" }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="#38bdf8"
              strokeWidth={2}
              fill="url(#ofRevGrad)"
              activeDot={{ r: 4, fill: "#38bdf8", stroke: "#0A0E16", strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="profit"
              name="Net Profit"
              stroke="#34d399"
              strokeWidth={1.75}
              fill="url(#ofProfGrad)"
              activeDot={{ r: 4, fill: "#34d399", stroke: "#0A0E16", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SimpleBarChart({
  data,
  height = 240,
  barColor = "#007fd4",
  currency = false,
  dataKey = "value",
  labelName = "Count",
}: {
  data: { label: string; value: number }[];
  height?: number;
  barColor?: string;
  currency?: boolean;
  dataKey?: string;
  labelName?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.055)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#52525b"
            tick={{ fill: "#8b92a1", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            dy={6}
          />
          <YAxis
            stroke="#52525b"
            tick={{ fill: "#8b92a1", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={currency ? 54 : 36}
            tickFormatter={(v) =>
              currency ? (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`) : String(v)
            }
          />
          <Tooltip
            content={<DarkTooltip currency={currency} />}
            cursor={{ fill: "rgba(255,255,255,0.035)" }}
          />
          <Bar
            dataKey={dataKey}
            name={labelName}
            fill={barColor}
            radius={[6, 6, 0, 0]}
            maxBarSize={40}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
