# Plan: OneFrame Studios Admin Dashboard / Agency Management System

**Source**: User feature request
**Complexity**: Large

## Summary

Build a complete agency management platform on top of the existing OneFrame Studios Next.js 16 codebase. The system currently has foundational models (Project, Editor, Client, Invoice, Payment, MediaAsset, TimeEntry, ContentBlock, Workflow) and admin routes for Dashboard, Clients, Projects, Finance, Settings, Slugs, Team, Timeline, Workflows, Analytics, AI, Media, Contacts, Content.

**Gap**: The existing admin pages are basic shells. The full feature set requires:
- Rich CRUD interfaces with modals, Kanban boards, tabbed detail drawers
- Pipeline/Kanban views for Leads and Projects
- Client 360° profile with tabs (Overview, Projects, Orders, Payments, Conversations, Files, Invoices, Activity)
- Project vault with multi-view (Grid/List/Kanban), media management, financial tracking, timeline
- Services/Packages/Pricing management with package builder
- Orders & Bookings with manual creation
- Tasks & Workflow with Kanban, calendar, overdue alerts
- Revisions & Feedback with timestamp-based comments
- Files & Assets manager with versioning
- Invoices & Payments with manual records + gateway integration prep
- Team roles & permissions
- Portfolio & Testimonials CMS
- Website Builder / Page CMS
- Client Portal (separate auth scope)
- AI Business Assistant, Workflow Automation, Unified Inbox (Phase 10)

---

## Patterns to Mirror

| Category | Source | Pattern |
|---|---|---|
| Admin Page Structure | `src/app/admin/page.tsx:1-10` | Server component with `auth()` check, `prisma` queries, passes data to client components |
| Client Components | `src/app/admin/clients/ClientsAdminClient.tsx` | `"use client"`, shadcn/ui components, complex state management |
| API Routes | `src/app/api/admin/clients/route.ts` | GET/POST with session check, `prisma` CRUD, Zod validation |
| Modal CRUD | `src/components/admin/EntityModal.tsx` | Radix Dialog, react-hook-form, Zod schema, optimistic updates |
| Kanban Board | `src/components/admin/ProjectKanbanBoard.tsx` | @dnd-kit or custom drag-drop, column-based state |
| Tabbed Interface | `src/components/admin/FinanceAdminClient.tsx` | Tabs with lazy-loaded tab content, server-fetched data |
| Data Table | `src/components/admin/DataTable.tsx` | TanStack Table or custom with sorting, filtering, pagination |
| Prisma Usage | `src/database/prisma.ts` | Singleton pattern, `import { prisma } from "@/auth"` |
| Path Aliases | `tsconfig.json:21-23` | `@/*` → `./src/*` |
| Theme/Styling | `src/app/globals.css` | Tailwind CSS 4 `@theme`, cinematic dark mode, glassmorphism |
| Notifications | `src/hooks/use-toast.ts` | Radix Toast, custom hook with variant support |

---

## Database Schema Extensions Required

Add to `prisma/schema.prisma`:

```prisma
// Lead/CRM enhancements
model Client {
  // ...existing fields
  instagramUrl    String?
  youtubeUrl      String?
  whatsappNumber  String?
  category        String?  // YOUTUBER, STREAMER, BUSINESS, CREATOR
  requiredService String?
  budget          Float?
  leadSource      String?
  followUpDate    DateTime?
  convertedAt     DateTime?
}

// Project enhancements
model Project {
  // ...existing fields
  orderId         String?     @db.ObjectId
  order           Order?      @relation(fields: [orderId], references: [id])
  revisionCount   Int         @default(0)
  maxRevisions    Int         @default(3)
  clientApproved  Boolean     @default(false)
  deliveredAt     DateTime?
  cancelledAt     DateTime?
  cancelReason    String?
}

// New: Order model
model Order {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  orderNumber     String   @unique  // ORD-2024-001
  clientId        String   @db.ObjectId
  client          Client   @relation(fields: [clientId], references: [id])
  serviceId       String?  @db.ObjectId
  service         Service? @relation(fields: [serviceId], references: [id])
  packageId       String?  @db.ObjectId
  package         Package? @relation(fields: [packageId], references: [id])
  customRequirements String?
  referenceFiles  String[]
  budget          Float?
  status          String   @default("PENDING")  // PENDING, CONFIRMED, ADVANCE_PAID, PROCESSING, COMPLETED, CANCELLED, REFUNDED
  paymentStatus   String   @default("UNPAID")   // UNPAID, ADVANCE, PARTIAL, PAID, REFUNDED
  advanceAmount   Float?
  advancePaidAt   DateTime?
  expectedDelivery DateTime?
  assignedEditorId String? @db.ObjectId
  assignedEditor  Editor?  @relation(fields: [assignedEditorId], references: [id])
  projectId       String?  @db.ObjectId
  project         Project? @relation(fields: [projectId], references: [id])
  createdAt       DateTime @default(now())
  updatedAt       DateTime @default(now()) @updatedAt

  @@map("orders")
}

// New: Service model
model Service {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  name            String
  slug            String   @unique
  icon            String?
  description     String?
  shortDescription String?
  startingPrice   Float
  pricingType     String   @default("FIXED")  // FIXED, HOURLY, PER_MINUTE, CUSTOM
  estimatedDelivery Int?   // in days
  revisionsIncluded Int   @default(2)
  category        String   // EDITING, DESIGN, THUMBNAIL, PACKAGE
  featured        Boolean  @default(false)
  visible         Boolean  @default(true)
  displayOrder    Int      @default(0)
  addOns          Json?    // [{name, price, description}]
  packages        Package[]
  orders          Order[]

  @@map("services")
}

// New: Package model
model Package {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  name            String
  slug            String   @unique
  description     String?
  serviceId       String   @db.ObjectId
  service         Service  @relation(fields: [serviceId], references: [id])
  quantity        Int      // e.g., 10 shorts
  unitPrice       Float    // price per unit
  totalPrice      Float
  discount        Float    @default(0)
  includedServices String[] // Service IDs
  bonusFeatures   String[]
  expiresAt       DateTime?
  featured        Boolean  @default(false)
  visible         Boolean  @default(true)
  orders          Order[]

  @@map("packages")
}

// New: Task model
model Task {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  title           String
  description     String?
  projectId       String?  @db.ObjectId
  project         Project? @relation(fields: [projectId], references: [id])
  orderId         String?  @db.ObjectId
  order           Order?   @relation(fields: [orderId], references: [id])
  assigneeId      String?  @db.ObjectId
  assignee        Editor?  @relation(fields: [assigneeId], references: [id])
  status          String   @default("TODO")  // TODO, IN_PROGRESS, REVIEW, DONE, BLOCKED
  priority        String   @default("MEDIUM")  // LOW, MEDIUM, HIGH, URGENT
  dueDate         DateTime?
  completedAt     DateTime?
  estimatedHours  Float?
  actualHours     Float?
  tags            String[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @default(now()) @updatedAt

  @@map("tasks")
}

// New: Revision model
model Revision {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  projectId       String   @db.ObjectId
  project         Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  requesterId     String   @db.ObjectId  // Client or Editor
  requesterType   String   // CLIENT, EDITOR
  timestamp       Float?   // Video timestamp in seconds
  description     String
  status          String   @default("PENDING")  // PENDING, IN_PROGRESS, RESOLVED, REJECTED
  response        String?
  respondedById   String?  @db.ObjectId
  respondedAt     DateTime?
  attachments     String[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @default(now()) @updatedAt

  @@map("revisions")
}

// New: Portfolio model
model PortfolioItem {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  title           String
  slug            String   @unique
  thumbnailUrl    String
  videoUrl        String?
  beforeUrl       String?
  afterUrl        String?
  category        String
  clientId        String?  @db.ObjectId
  client          Client?  @relation(fields: [clientId], references: [id])
  projectId       String?  @db.ObjectId
  project         Project? @relation(fields: [projectId], references: [id])
  description     String?
  tools           String[]
  clientName      String?
  showClientName  Boolean  @default(false)
  featured        Boolean  @default(false)
  publishedAt     DateTime?
  tags            String[]
  displayOrder    Int      @default(0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @default(now()) @updatedAt

  @@map("portfolio_items")
}

// New: Testimonial model
model Testimonial {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  clientId        String?  @db.ObjectId
  client          Client?  @relation(fields: [clientId], references: [id])
  clientName      String
  clientPhoto     String?
  review          String
  rating          Int      @default(5)  // 1-5
  projectId       String?  @db.ObjectId
  project         Project? @relation(fields: [projectId], references: [id])
  approved        Boolean  @default(false)
  displayed       Boolean  @default(false)
  displayOrder    Int      @default(0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @default(now()) @updatedAt

  @@map("testimonials")
}

// New: Role/Permission models
model Role {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String   @unique  // OWNER, ADMIN, PROJECT_MANAGER, EDITOR, DESIGNER, SUPPORT
  description String?
  permissions Json     // {resource: {action: boolean}[]}
  createdAt   DateTime @default(now())
  updatedAt   DateTime @default(now()) @updatedAt

  @@map("roles")
}

model Editor {
  // ...existing fields
  roleId      String?  @db.ObjectId
  role        Role?    @relation(fields: [roleId], references: [id])
}

// New: Notification model
model Notification {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  userId      String   @db.ObjectId  // Editor or Client
  userType    String   // EDITOR, CLIENT
  type        String   // LEAD_NEW, ORDER_NEW, PAYMENT_RECEIVED, DEADLINE, REVISION, APPROVAL, MENTION
  title       String
  message     String
  entityId    String?  // Related entity ID
  entityType  String?  // PROJECT, ORDER, INVOICE, TASK, REVISION
  read        Boolean  @default(false)
  readAt      DateTime?
  actionUrl   String?
  createdAt   DateTime @default(now())

  @@map("notifications")
}

// New: Integration model
model Integration {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String   // WHATSAPP, DISCORD, GMAIL, GOOGLE_DRIVE, ANALYTICS, RAZORPAY, STRIPE, INSTAGRAM, YOUTUBE
  enabled     Boolean  @default(false)
  config      Json     // {apiKey, webhookUrl, credentials}
  lastSync    DateTime?
  status      String   @default("DISCONNECTED")  // CONNECTED, DISCONNECTED, ERROR
  createdAt   DateTime @default(now())
  updatedAt   DateTime @default(now()) @updatedAt

  @@map("integrations")
}

// ContentBlock enhancements for Website Builder
model ContentBlock {
  // ...existing fields
  locale        String   @default("en")
  version       Int      @default(1)
  publishedAt   DateTime?
  // Add preview support
  previewData   Json?
}
```

---

## Phase Breakdown (10 Phases)

### Phase 1: Foundation & Core Infrastructure (Week 1-2)
**Priority**: Essential

| Task | Action | Files |
|---|---|---|
| 1.1 | Run `npx prisma db push` + `npx prisma generate` with new schema | `prisma/schema.prisma` |
| 1.2 | Create shared admin components: `DataTable`, `EntityModal`, `StatusBadge`, `EmptyState`, `BulkActions`, `DateRangePicker`, `CurrencyInput` | `src/components/admin/` |
| 1.3 | Create admin layout wrapper with breadcrumbs, page header, actions | `src/app/admin/AdminLayout.tsx` |
| 1.4 | Add Zod schemas for all new models | `src/lib/validations/` |
| 1.5 | Create base API route handlers with auth, validation, error handling | `src/app/api/admin/[resource]/route.ts` |

**Validation**: `npx tsc --noEmit`, `npm run build`, all new models queryable

---

### Phase 2: Leads, CRM & Clients (Week 2-3)
**Priority**: Essential

| Task | Action | Files |
|---|---|---|
| 2.1 | Enhance `ClientsAdminClient.tsx` → Full Kanban pipeline (LEAD→QUALIFIED→ACTIVE→PAST→ARCHIVED) with drag-drop | `src/app/admin/clients/ClientsAdminClient.tsx` |
| 2.2 | Add lead scoring badge component | `src/components/admin/LeadScoringBadge.tsx` (exists) |
| 2.3 | Create `ClientDetailDrawer.tsx` with 8 tabs: Overview, Projects, Orders, Payments, Conversations, Files, Invoices, Activity | `src/components/admin/ClientDetailDrawer.tsx` |
| 2.4 | Add `ClientInteraction` CRUD in drawer (timeline, logging, types: EMAIL, CALL, MEETING, NOTE, PROPOSAL, CONTRACT) | `src/components/admin/InteractionTimeline.tsx` |
| 2.5 | Create Leads list view with filters (status, source, assigned, date range) | `src/app/admin/leads/page.tsx` (new) |
| 2.6 | Add lead conversion action (Lead → Client) | API + UI |
| 2.7 | Add bulk actions: tag, assign, export, change status | `BulkActions.tsx` |

**Validation**: Lead pipeline drag-drop works, Client drawer loads all tabs, interactions persist

---

### Phase 3: Services, Packages & Orders (Week 3-4)
**Priority**: Essential

| Task | Action | Files |
|---|---|---|
| 3.1 | Create Services management page with CRUD modal | `src/app/admin/services/page.tsx` |
| 3.2 | Create Package builder with quantity, unit price, discounts, featured toggle | `src/app/admin/packages/page.tsx` |
| 3.3 | Create Orders management with manual order creation | `src/app/admin/orders/page.tsx` |
| 3.4 | Link Orders → Services/Packages with auto-price calculation | Order modal |
| 3.5 | Add order status workflow: PENDING→CONFIRMED→ADVANCE_PAID→PROCESSING→COMPLETED | `EntityModal` + API |
| 3.6 | Create advance payment tracking | Order detail |
| 3.7 | Auto-create Project from confirmed Order | Workflow trigger |

**Validation**: Services/Packages CRUD, Order creation with price calc, status transitions work

---

### Phase 4: Projects Vault & Editor Assignment (Week 4-5)
**Priority**: Essential

| Task | Action | Files |
|---|---|---|
| 4.1 | Enhance `ProjectsAdminClient.tsx` → Multi-view: Grid, List, Kanban (by stage) | `src/app/admin/projects/ProjectsAdminClient.tsx` |
| 4.2 | Project detail tabs: Overview, Media, Financials, Timeline, Tasks, Revisions | `src/components/admin/ProjectDetailTabs.tsx` (new) |
| 4.3 | Media Asset management: upload, versioning, type tags, deliverable marking | `src/components/admin/MediaAssetGallery.tsx` |
| 4.4 | Project financials: budget vs spent, inline expense entry, currency | `src/components/admin/ProjectFinancials.tsx` |
| 4.5 | Timeline/Milestones visualization from `Project.timeline` JSON | `src/components/admin/ProjectTimeline.tsx` |
| 4.6 | Editor assignment with capacity planning (`Editor.capacityPercent`) | Assignment modal |
| 4.7 | Revision counter, client approval workflow | Revision tabs + API |

**Validation**: All project views render, media uploads work, financials calculate, assignments respect capacity

---

### Phase 5: Tasks, Workflow & Revisions (Week 5-6)
**Priority**: Essential

| Task | Action | Files |
|---|---|---|
| 5.1 | Task management: Kanban board, calendar view, overdue alerts | `src/app/admin/tasks/page.tsx` (new) |
| 5.2 | Task assignment to editors, deadlines, priorities, tags | Task modal |
| 5.3 | Revisions system: timestamp-based feedback, status workflow, client portal sync | `src/components/admin/RevisionManager.tsx` (new) |
| 5.4 | Workflow Engine UI: visual builder for triggers/conditions/actions | `src/components/admin/WorkflowEngine.tsx` (enhance) |
| 5.5 | Automation: Order confirmed → create tasks, notify editor, create Project | Workflow triggers |

**Validation**: Task Kanban works, revisions persist with timestamps, workflows execute

---

### Phase 6: Files, Assets & Delivery (Week 6-7)
**Priority**: Essential

| Task | Action | Files |
|---|---|---|
| 6.1 | Central Files manager: folders, drag-drop, previews, version history | `src/app/admin/files/page.tsx` (new) |
| 6.2 | File access permissions (client/editor/admin) | File manager + API |
| 6.3 | Delivery tracking: download links, expiry, access logs | Delivery tab in Project |
| 6.4 | Storage usage dashboard, cleanup policies | Settings → Storage |
| 6.5 | Vercel Blob integration for uploads | `src/lib/storage.ts` |

**Validation**: File upload/download works, permissions enforced, storage tracked

---

### Phase 7: Invoices, Payments & Expenses (Week 7-8)
**Priority**: High

| Task | Action | Files |
|---|---|---|
| 7.1 | Enhance `FinanceAdminClient.tsx`: Recurring invoices, payment links, tax config | `src/app/admin/finance/FinanceAdminClient.tsx` |
| 7.2 | Recurring Invoice Manager: templates, schedules (monthly/quarterly) | `src/components/admin/RecurringInvoiceManager.tsx` |
| 7.3 | Payment Gateway prep: Stripe/PayPal payment links, webhook handlers | `src/app/api/admin/finance/payments/webhook/route.ts` |
| 7.4 | Tax Rates by region, auto-calculate on line items | `src/components/admin/TaxRateEditor.tsx` |
| 7.5 | Expense Approval Workflow: SUBMITTED→APPROVED→REIMBURSED | Expense modal + workflow |
| 7.6 | Profitability Reports: Project P&L (revenue - expenses - editor costs) | `src/components/admin/ProfitabilityReport.tsx` |
| 7.7 | Editor Payouts: TimeEntry × hourlyRate + billable Expenses | `src/components/admin/EditorPayoutCalculator.tsx` |
| 7.8 | Aging Reports: Current, 30, 60, 90+ days | Reports tab |

**Validation**: Invoices generate, payments record, reports calculate correctly, payouts match time entries

---

### Phase 8: Team Roles, Portfolio & Testimonials (Week 8-9)
**Priority**: High

| Task | Action | Files |
|---|---|---|
| 8.1 | Role management: CRUD roles, permission matrix per resource/action | `src/app/admin/roles/page.tsx` (new) |
| 8.2 | Assign roles to editors, enforce on API/client | Middleware + hooks |
| 8.3 | Portfolio management: CRUD, categories, featured, client permission | `src/app/admin/portfolio/page.tsx` (new) |
| 8.4 | Testimonials: collect, approve, display on website | `src/app/admin/testimonials/page.tsx` (new) |
| 8.5 | Team performance dashboard: completed tasks, hours, utilization | Dashboard widget |

**Validation**: Roles enforce correctly, Portfolio/Testimonials CRUD, permissions work

---

### Phase 9: Website CMS & Client Portal (Week 9-11)
**Priority**: High

| Task | Action | Files |
|---|---|---|
| 9.1 | Website Builder: ContentBlock editor per page (Home, About, Services, Contact, etc.) | `src/app/admin/website/page.tsx` (new) |
| 9.2 | Rich text / Markdown / Image / Video / Gallery / JSON block types | `ContentBlockEditor.tsx` (enhance) |
| 9.3 | Preview mode before publish | Preview route |
| 9.4 | Client Portal: Separate auth scope, client-only routes | `src/app/client/` (new) |
| 9.5 | Client Portal pages: Dashboard, My Orders, My Projects, Upload Files, Feedback, Approvals, Downloads, Invoices, Payments, Messages, Profile | `src/app/client/` |
| 9.6 | Client data isolation (RLS or query scoping) | API + Prisma |

**Validation**: Website CMS edits reflect on public site, Client Portal isolates data correctly

---

### Phase 10: AI, Automation & Advanced Analytics (Week 11-13)
**Priority**: Advanced

| Task | Action | Files |
|---|---|---|
| 10.1 | AI Business Assistant: summarize leads, overdue alerts, reply suggestions | `src/app/admin/ai/AIAdminClient.tsx` (enhance) |
| 10.2 | Video Review System: timestamp comments, frame-accurate approvals | New component |
| 10.3 | Unified Inbox: client conversations, follow-ups, support | `src/app/admin/inbox/page.tsx` (new) |
| 10.4 | Advanced Analytics: cohort, churn, LTV, pipeline velocity | `src/app/admin/analytics/AnalyticsAdminClient.tsx` |
| 10.5 | Profit & Expense tracking: editor costs, subscriptions, gross/net profit | Finance → Profit tab |

**Validation**: AI features respond, video review works, inbox aggregates messages

---

## Files to Change / Create

| File | Action | Why |
|---|---|---|
| `prisma/schema.prisma` | UPDATE | Add 8 new models + extend 4 existing |
| `src/app/admin/AdminLayout.tsx` | CREATE | Consistent admin shell |
| `src/app/admin/leads/page.tsx` | CREATE | Leads list view |
| `src/app/admin/services/page.tsx` | CREATE | Services CRUD |
| `src/app/admin/packages/page.tsx` | CREATE | Package builder |
| `src/app/admin/orders/page.tsx` | CREATE | Orders management |
| `src/app/admin/tasks/page.tsx` | CREATE | Task Kanban |
| `src/app/admin/files/page.tsx` | CREATE | File manager |
| `src/app/admin/roles/page.tsx` | CREATE | Role management |
| `src/app/admin/portfolio/page.tsx` | CREATE | Portfolio CMS |
| `src/app/admin/testimonials/page.tsx` | CREATE | Testimonials CMS |
| `src/app/admin/website/page.tsx` | CREATE | Website builder |
| `src/app/client/` (multiple) | CREATE | Client Portal |
| `src/components/admin/ClientDetailDrawer.tsx` | UPDATE | 8-tab client 360° |
| `src/components/admin/ProjectDetailTabs.tsx` | CREATE | Project multi-tab |
| `src/components/admin/RevisionManager.tsx` | CREATE | Revisions system |
| `src/components/admin/TaskKanbanBoard.tsx` | CREATE | Task Kanban |
| `src/components/admin/FileManager.tsx` | CREATE | Central files |
| `src/components/admin/RoleManager.tsx` | CREATE | Role/Permission UI |
| `src/components/admin/WebsiteBuilder.tsx` | CREATE | Page builder |
| `src/components/admin/ClientPortalLayout.tsx` | CREATE | Client portal shell |
| `src/lib/validations/` | CREATE | Zod schemas |
| `src/lib/storage.ts` | CREATE | Vercel Blob wrapper |
| `src/middleware/role-check.ts` | CREATE | Role enforcement |
| `src/app/api/admin/` (multiple) | CREATE/UPDATE | API routes for new models |

---

## Validation Commands

```bash
# Type checking
npx tsc --noEmit

# Lint
npm run lint

# Build
npm run build

# Database
npx prisma db push
npx prisma generate

# Test admin routes (manual)
# Visit: /admin, /admin/clients, /admin/projects, /admin/finance, /admin/orders, /admin/tasks, /admin/roles, /admin/portfolio, /admin/website, /client
```

---

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Schema migration breaks existing data | Medium | Backup DB, test on staging, use `@db.ObjectId` consistency |
| Client Portal auth complexity | High | Use separate NextAuth config or middleware scoping, test thoroughly |
| Drag-drop Kanban performance | Medium | Virtualize columns, debounce updates, optimistic UI |
| File upload size limits | Medium | Use Vercel Blob direct upload, chunk large files |
| Role permission edge cases | Medium | Centralize permission checks in `lib/permissions.ts`, unit test |
| AI feature costs/unreliability | Low | Feature flag, fallback to manual, cache responses |
| Bundle size growth | Medium | Code-split admin routes, lazy-load heavy components |

---

## Acceptance Criteria

- [ ] All 10 phases complete
- [ ] `npx tsc --noEmit` passes (0 errors)
- [ ] `npm run build` succeeds
- [ ] All admin routes load without 500 errors
- [ ] Lead pipeline drag-drop works end-to-end
- [ ] Client 360° drawer shows all 8 tabs with data
- [ ] Project multi-view (Grid/List/Kanban) switches
- [ ] Order creation calculates price from Service/Package
- [ ] Task Kanban with assignments works
- [ ] Revisions persist with timestamps
- [ ] File manager uploads to Vercel Blob
- [ ] Invoices generate, payments record, reports calculate
- [ ] Roles enforce on API and client components
- [ ] Portfolio/Testimonials appear on public website
- [ ] Website CMS edits reflect on public pages
- [ ] Client Portal isolates data per client
- [ ] All existing functionality preserved (Dashboard, Analytics, Slugs, Team, Timeline, Workflows, Media, Contacts, Content, AI)