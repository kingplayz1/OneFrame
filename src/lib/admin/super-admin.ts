export const SUPER_ADMIN_DISCORD_ID = "786249176010194954";

const DISCORD_EPOCH_MS = BigInt("1420070400000");
const SNOWFLAKE_RE = /^\d{17,20}$/;

export function isValidDiscordSnowflake(id: string): boolean {
  return SNOWFLAKE_RE.test(id.trim());
}

export function isSuperAdminDiscordId(id: string): boolean {
  return id.trim() === SUPER_ADMIN_DISCORD_ID;
}

export function normalizeAdminIdList(raw: string | null | undefined): string[] {
  const parts = (raw ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && isValidDiscordSnowflake(s));
  const unique = new Set<string>([SUPER_ADMIN_DISCORD_ID, ...parts]);
  return Array.from(unique);
}

export function enforceSuperAdminInString(raw: string | null | undefined): string {
  return normalizeAdminIdList(raw).join(", ");
}

export interface DecodedDiscordSnowflake {
  id: string;
  valid: boolean;
  createdAtIso: string;
  createdAtUtc: string;
  ageYears: number;
  ageMonths: number;
  ageDays: number;
  ageLabel: string;
  workerId: number;
  processId: number;
  increment: number;
  isSuperAdmin: boolean;
}

export function decodeDiscordSnowflake(rawId: string): DecodedDiscordSnowflake | null {
  const id = rawId.trim();
  if (!isValidDiscordSnowflake(id)) return null;

  let snowflake: bigint;
  try {
    snowflake = BigInt(id);
  } catch {
    return null;
  }

  const timestampMs = Number((snowflake >> BigInt(22)) + DISCORD_EPOCH_MS);
  const created = new Date(timestampMs);
  if (Number.isNaN(created.getTime())) return null;

  // Reject impossible future timestamps
  const now = new Date();
  if (created.getTime() > now.getTime() + 86400000) return null;

  let years = now.getUTCFullYear() - created.getUTCFullYear();
  let months = now.getUTCMonth() - created.getUTCMonth();
  let days = now.getUTCDate() - created.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)).getUTCDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "mo" : "mos"}`);
  parts.push(`${days} ${days === 1 ? "day" : "days"}`);

  return {
    id,
    valid: true,
    createdAtIso: created.toISOString(),
    createdAtUtc: created.toUTCString(),
    ageYears: years,
    ageMonths: months,
    ageDays: days,
    ageLabel: parts.join(" "),
    workerId: Number((snowflake & BigInt(0x3e0000)) >> BigInt(17)),
    processId: Number((snowflake & BigInt(0x1f000)) >> BigInt(12)),
    increment: Number(snowflake & BigInt(0xfff)),
    isSuperAdmin: isSuperAdminDiscordId(id),
  };
}

const DISCORD_BADGE_MAP: [number, string][] = [
  [1 << 0, "Discord Staff"],
  [1 << 1, "Partnered Server Owner"],
  [1 << 2, "HypeSquad Events"],
  [1 << 3, "Bug Hunter Level 1"],
  [1 << 6, "HypeSquad Bravery"],
  [1 << 7, "HypeSquad Brilliance"],
  [1 << 8, "HypeSquad Balance"],
  [1 << 9, "Early Supporter"],
  [1 << 14, "Bug Hunter Level 2"],
  [1 << 16, "Verified Bot"],
  [1 << 17, "Early Verified Bot Developer"],
  [1 << 18, "Certified Moderator"],
  [1 << 22, "Active Developer"],
];

export function decodeDiscordBadges(publicFlags: number | undefined): string[] {
  if (!publicFlags || typeof publicFlags !== "number") return [];
  return DISCORD_BADGE_MAP.filter(([flag]) => (publicFlags & flag) === flag).map(([, name]) => name);
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
