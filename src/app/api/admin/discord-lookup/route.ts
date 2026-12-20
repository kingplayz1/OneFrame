import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  decodeDiscordBadges,
  decodeDiscordSnowflake,
  isValidDiscordSnowflake,
} from "@/lib/admin/super-admin";

export interface DiscordLookupResult {
  id: string;
  isSuperAdmin: boolean;
  snowflake: ReturnType<typeof decodeDiscordSnowflake>;
  profileFetched: boolean;
  notice?: string;
  profile?: {
    username: string;
    globalName: string | null;
    discriminator: string;
    avatarUrl: string;
    bannerUrl: string | null;
    accentColor: string | null;
    bot: boolean;
    system: boolean;
    badges: string[];
    guildMember?: {
      nick: string | null;
      joinedAt: string | null;
      roleCount: number;
      inConfiguredGuild: boolean;
    };
  };
}

export async function GET(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const rawId = req.nextUrl.searchParams.get("id") ?? "";
  const id = rawId.trim();

  if (!isValidDiscordSnowflake(id)) {
    return NextResponse.json(
      { error: "Invalid Discord User ID. Enter a 17 to 20 digit numeric ID." },
      { status: 400 }
    );
  }

  const snowflake = decodeDiscordSnowflake(id);
  if (!snowflake) {
    return NextResponse.json(
      { error: "Could not decode timestamp from that Discord User ID." },
      { status: 400 }
    );
  }

  const base: DiscordLookupResult = {
    id,
    isSuperAdmin: snowflake.isSuperAdmin,
    snowflake,
    profileFetched: false,
  };

  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!botToken) {
    base.notice =
      "Account age and creation date were decoded from the Discord ID. Add DISCORD_BOT_TOKEN to server environment variables to fetch live username, avatar, banner, and badges.";
    return NextResponse.json(base);
  }

  try {
    const userRes = await fetch(`https://discord.com/api/v10/users/${encodeURIComponent(id)}`, {
      headers: {
        Authorization: `Bot ${botToken}`,
      },
      cache: "no-store",
    });

    if (!userRes.ok) {
      base.notice =
        userRes.status === 404
          ? "No live Discord account matched this ID, but snowflake timestamp info is shown below."
          : `Discord API returned status ${userRes.status}. Verify DISCORD_BOT_TOKEN is valid.`;
      return NextResponse.json(base);
    }

    const user = (await userRes.json()) as {
      id: string;
      username: string;
      global_name?: string | null;
      discriminator?: string;
      avatar?: string | null;
      banner?: string | null;
      accent_color?: number | null;
      bot?: boolean;
      system?: boolean;
      public_flags?: number;
    };

    const defaultIndex = (() => {
      try {
        return Number((BigInt(id) >> BigInt(22)) % BigInt(6));
      } catch {
        return 0;
      }
    })();

    const avatarExt = user.avatar?.startsWith("a_") ? "gif" : "png";
    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${id}/${user.avatar}.${avatarExt}?size=256`
      : `https://cdn.discordapp.com/embed/avatars/${defaultIndex}.png`;

    const bannerExt = user.banner?.startsWith("a_") ? "gif" : "png";
    const bannerUrl = user.banner
      ? `https://cdn.discordapp.com/banners/${id}/${user.banner}.${bannerExt}?size=600`
      : null;

    const accentColor =
      typeof user.accent_color === "number"
        ? `#${user.accent_color.toString(16).padStart(6, "0")}`
        : null;

    let guildMember: NonNullable<DiscordLookupResult["profile"]>["guildMember"];
    const guildId = process.env.DISCORD_GUILD_ID?.trim();
    if (guildId && /^\d{17,20}$/.test(guildId)) {
      const mRes = await fetch(
        `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(id)}`,
        {
          headers: { Authorization: `Bot ${botToken}` },
          cache: "no-store",
        }
      );
      if (mRes.ok) {
        const m = (await mRes.json()) as {
          nick?: string | null;
          joined_at?: string | null;
          roles?: string[];
        };
        guildMember = {
          nick: m.nick ?? null,
          joinedAt: m.joined_at ?? null,
          roleCount: Array.isArray(m.roles) ? m.roles.length : 0,
          inConfiguredGuild: true,
        };
      } else {
        guildMember = {
          nick: null,
          joinedAt: null,
          roleCount: 0,
          inConfiguredGuild: false,
        };
      }
    }

    base.profileFetched = true;
    base.profile = {
      username: user.username,
      globalName: user.global_name ?? null,
      discriminator: user.discriminator ?? "0",
      avatarUrl,
      bannerUrl,
      accentColor,
      bot: Boolean(user.bot),
      system: Boolean(user.system),
      badges: decodeDiscordBadges(user.public_flags),
      guildMember,
    };

    return NextResponse.json(base);
  } catch {
    base.notice = "Unable to reach Discord API right now. Snowflake details are still available.";
    return NextResponse.json(base);
  }
}
