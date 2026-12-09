# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**OneFrame Studios** — A Next.js 16.2.10 portfolio/admin site for a video editing studio. Built with React 19, TypeScript, Tailwind CSS 4, Prisma (MongoDB), NextAuth (Discord), Framer Motion, and Three.js (@react-three/fiber + drei).

## Commands

```bash
# Development
npm run dev              # Start dev server (Turbopack)
npm run build            # Production build
npm run start            # Start production server
npm run lint             # Run ESLint
npm run postinstall      # Runs prisma generate

# Database
npx prisma db push       # Push schema changes to MongoDB
npx prisma generate      # Generate Prisma client
npx prisma studio        # Open Prisma Studio
npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts    # Seed database
npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/set-admin.ts  # Promote users to ADMIN

# URL Slug & Redirect Management
npx prisma db push       # Run after schema changes to UrlSlug/UrlRedirect models
npx prisma generate      # Regenerate client after schema changes
```

## Architecture

### Key Directories
```
src/
├── app/                    # Next.js App Router
│   ├── admin/              # Admin dashboard (protected, ADMIN role required)
│   │   ├── contacts/       # Contact submissions management
│   │   ├── projects/       # Project vault management
│   │   ├── settings/       # Site configuration
│   │   ├── slugs/          # URL Slug & Redirect Management
│   │   ├── team/           # Team/Editor management
│   │   └── timeline/       # Timeline events
│   ├── api/                # API routes
│   │   ├── auth/[...nextauth]/  # NextAuth handler
│   │   ├── admin/          # Admin API endpoints
│   │   └── slug-router/    # Dynamic slug routing & redirects
│   ├── about/, contact/, projects/, services/, team/  # Public pages
│   ├── globals.css         # Tailwind + custom CSS
│   ├── layout.tsx          # Root layout (Navbar, Footer, CustomCursor, SoundEffects)
│   ├── page.tsx            # Home page (server component, fetches data)
│   └── HomeClient.tsx      # Heavy client component (hero, services, featured work, stats, CTA)
├── components/             # Shared components
│   ├── Navbar.tsx, Footer.tsx, AdminSidebar.tsx
│   ├── Cinematic3D.tsx     # Three.js hero background (react-three-fiber)
│   ├── CustomCursor.tsx, SoundEffects.tsx
│   └── AdminCharts.tsx     # Recharts dashboard
├── auth.ts                 # NextAuth config (Discord provider, role logic)
├── database/
│   ├── prisma.ts           # Prisma singleton
│   └── slug-service.ts     # Slug/Redirect database operations
├── lib/
│   └── slug-utils.ts       # Slug generation, validation, sanitization
├── hooks/
│   └── use-toast.ts        # Toast notification hook
├── components/ui/          # shadcn/ui components (Button, Input, Select, etc.)
└── middleware/
    └── slug-router.middleware.ts  # Slug-based routing middleware
```

### Database (MongoDB via Prisma)
Models: `User`, `Account`, `Session`, `VerificationToken`, `Project`, `Editor`, `TimelineEvent`, `ContactSubmission`, `SiteConfig`, `UrlSlug`, `UrlRedirect`

Key relationships:
- `User` has `role` (default "USER", promoted to "ADMIN" via Discord ID checks)
- `Editor` — team members with portfolio data (slug-based URLs)
- `Project` — showcase work linked to `Editor`
- `SiteConfig` — key-value store for contact info + dynamic admin Discord IDs
- `UrlSlug` — dynamic URL slugs for any entity (Product, Blog, Page, Category, Editor, Project)
- `UrlRedirect` — 301/302/307 redirects for SEO equity preservation

### Authentication (NextAuth v5 beta)
- Provider: Discord OAuth (scopes: `identify email guilds guilds.members.read`)
- **Important**: Discord returns `iss=https://discord.com` — must set `issuer: "https://discord.com"` in `DiscordProvider` config (auth.ts:77) to avoid "unexpected iss" error
- Admin detection (in `auth.ts:79-119`):
  1. Hardcoded `MASTER_ADMIN_DISCORD_IDS` + `ADMIN_DISCORD_IDS` env
  2. `SiteConfig.adminDiscordIds` from DB
  3. Discord guild role check (`WEB_ADMIN_ROLE_ID`)
- Session callback reads role fresh from DB on every request

### Styling
- Tailwind CSS 4 with `@theme` directive
- Custom colors: `--color-brand-accent` (#007fd4), `--color-brand-dark` (#050505)
- Cinematic aesthetic: dark theme, film grain overlays, custom cursor, sound effects

### 3D/Animation Stack
- `@react-three/fiber` + `@react-three/drei` for WebGL hero background
- `framer-motion` for scroll/page animations
- `CustomCursor` + `SoundEffects` for immersive UX

### URL Slug & Redirect Management System
- **Middleware**: `src/middleware/slug-router.middleware.ts` — catches all non-admin, non-API, non-static routes; checks redirects first (301/302/307), then slug matches; rewrites to internal paths
- **API**: `src/app/api/slug-router/route.ts` — GET for middleware lookups, POST for CRUD operations
- **Utilities**: `src/lib/slug-utils.ts` — `generateSlug()` (lowercase, hyphens, stop words, 75 chars), `sanitizeSlug()`, `isValidSlug()`, `generateSlugVariants()`
- **Service**: `src/database/slug-service.ts` — full CRUD for UrlSlug/UrlRedirect with health check
- **Admin UI**: `src/app/admin/slugs/SlugManagementClient.tsx` — tabs for slugs/redirects, real-time conflict checking, edit modals, archive confirmations
- **Models**: `UrlSlug` (unique slug, entityType, entityId, status), `UrlRedirect` (unique oldSlug, newSlug, redirectType, status)
- **Navigation**: Added to `AdminSidebar.tsx` with Link icon

## Important Patterns

### Server vs Client Components
- `page.tsx` files are Server Components by default (fetch data, pass to Client Components)
- Heavy interactive sections use `"use client"` (HomeClient, Cinematic3D, AdminCharts)
- Admin pages are Server Components with `auth()` call for protection

### API Routes
- Admin APIs under `src/app/api/admin/` — CRUD for projects, editors, contacts, timeline, settings
- All admin APIs check `session?.user?.role === "ADMIN"` before operations

### Prisma Usage
- Singleton in `src/database/prisma.ts` (prevents hot-reload connection exhaustion)
- Import via `import { prisma } from "@/auth"` (re-exported from auth.ts)

### Path Aliases
- `@/*` → `./src/*` (configured in tsconfig.json)

## Environment Variables
Required in `.env`:
- `DATABASE_URL` — MongoDB connection string
- `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` — Discord OAuth
- `AUTH_SECRET` / `NEXTAUTH_SECRET` — NextAuth secret
- `DISCORD_WEB_ADMIN_ROLE_ID` — Discord role for admin check
- `DISCORD_GUILD_ID` (optional) — Specific guild for role check
- `ADMIN_DISCORD_IDS` (optional) — Comma-separated additional admin Discord IDs

## Notes for Future Work
- The codebase uses **Next.js 16** with **React 19** — some patterns may differ from older versions
- All admin routes require ADMIN role; middleware not used, checks are inline in page/API
- Cinematic 3D background is heavy — lazy-load or optimize for production if needed
- `Cinematic3D` uses module-level mouse state for SSR compatibility
- `HomeClient.tsx` is ~500 lines — consider splitting if adding more sections

### Admin Panel Components
- Uses shadcn/ui pattern with Radix UI primitives in `src/components/ui/`
- Components: Button, Input, Select, Badge, Card, Table, Alert, Toast, Label
- Toast system: `src/hooks/use-toast.ts` with Radix UI Toast
- Path alias: `@/components/ui` via `src/components/ui/index.ts` barrel export

### Common TypeScript Patterns
- Prisma singleton: `import prisma from "@/database/prisma"` (default export)
- NextAuth session role: use type assertion `(session?.user as any)?.role` since role isn't in default types
- Server components default; use `"use client"` for interactive components
- Path aliases: `@/*` → `./src/*`