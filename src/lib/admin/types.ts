export type LeadStatus =
  | "New"
  | "Contacted"
  | "Quoted"
  | "Won"
  | "Closed"
  | "Interested"
  | "Negotiation"
  | "Proposal Sent"
  | "Converted"
  | "Lost";

export type ClientCategory = "YouTuber" | "Streamer" | "Business" | "Creator" | "Agency";

export type ProjectStatus =
  | "New Project"
  | "Waiting for Advance"
  | "Brief Received"
  | "Assigned to Editor"
  | "Editing"
  | "Internal Review"
  | "Client Review"
  | "Revision Requested"
  | "Approved"
  | "Completed"
  | "Delivered"
  | "Cancelled";

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Advance Paid"
  | "Processing"
  | "Completed"
  | "Cancelled"
  | "Refunded";

export type TaskStatus = "To Do" | "In Progress" | "Review" | "Done";
export type PriorityLevel = "Low" | "Medium" | "High" | "Urgent";

export type InvoiceStatus = "Unpaid" | "Draft" | "Sent" | "Partial" | "Paid" | "Overdue" | "Cancelled";
export type PaymentMethod = "UPI" | "Bank Transfer" | "Razorpay" | "Stripe" | "Cash" | "Other";

export type AssetCategory =
  | "Client Footage"
  | "Raw Project Files"
  | "Edited Videos"
  | "Thumbnails"
  | "Graphics"
  | "Logos"
  | "Brand Assets"
  | "Final Deliveries"
  | "Contracts & Documents";

export const DEFAULT_ROLE_NAMES = [
  "Owner",
  "Administrator",
  "Project Manager",
  "Video Editor",
  "Graphic Designer",
  "Client Support",
] as const;

export type TeamRole = string;

export interface LeadReplyRecord {
  id: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
  status: "Sent" | "Logged (No Mailtrap)";
}

export interface Lead {
  id: string;
  name: string;
  instagram: string;
  email: string;
  whatsapp: string;
  youtube: string;
  category: ClientCategory;
  service: string;
  budget: number;
  source: string;
  notes: string;
  followUpDate: string;
  status: LeadStatus;
  createdAt: string;
  replies?: LeadReplyRecord[];
}

export interface ClientNote {
  id: string;
  date: string;
  author: string;
  text: string;
}

export interface ClientRecord {
  id: string;
  code: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  instagram: string;
  youtube: string;
  category: ClientCategory;
  status: "Active" | "VIP" | "Inactive" | "Lead";
  joinedAt: string;
  notes: string;
  avatarInitials: string;
  conversations: ClientNote[];
}

export interface ProjectMilestone {
  id: string;
  label: string;
  date: string;
  done: boolean;
}

export interface ProjectRecord {
  id: string;
  code: string;
  name: string;
  clientId: string;
  service: string;
  editorId: string;
  status: ProjectStatus;
  startDate: string;
  deadline: string;
  totalPrice: number;
  advance: number;
  priority: PriorityLevel;
  progress: number;
  revisionCount: number;
  maxRevisions: number;
  sourceUrl: string;
  outputUrl: string;
  notes: string;
  clientApproved: boolean;
  milestones: ProjectMilestone[];
}

export interface OrderRecord {
  id: string;
  code: string;
  clientId: string;
  service: string;
  packageName: string;
  requirements: string;
  referenceUrl: string;
  budget: number;
  paymentStatus: "Unpaid" | "Advance Paid" | "Paid" | "Refunded";
  status: OrderStatus;
  orderDate: string;
  expectedDelivery: string;
  source: "Website" | "Instagram" | "WhatsApp" | "Email" | "Discord";
}

export interface TaskRecord {
  id: string;
  projectId: string;
  title: string;
  assigneeId: string;
  status: TaskStatus;
  priority: PriorityLevel;
  dueDate: string;
  notes: string;
  comments: { id: string; author: string; text: string; date: string }[];
}

export interface MessageThread {
  id: string;
  clientId: string;
  subject: string;
  channel: "Portal" | "WhatsApp" | "Email" | "Instagram" | "Discord";
  unread: boolean;
  updatedAt: string;
  messages: {
    id: string;
    sender: "client" | "team";
    senderName: string;
    text: string;
    time: string;
  }[];
}

export interface ServiceRecord {
  id: string;
  name: string;
  category:
    | "Video Editing"
    | "Short-Form"
    | "Finishing & VFX"
    | "Design & Branding"
    | "Design"
    | "Bundles"
    | "Branding";
  contactService?: string;
  description: string;
  priceMin: number;
  priceMax: number;
  pricingType: "Fixed" | "Hourly" | "Per Minute" | "Custom";
  unitLabel: string;
  deliveryTime: string;
  revisions: number;
  addOns: string[];
  featured: boolean;
  enabled: boolean;
  displayOrder: number;
}

export interface PackageRecord {
  id: string;
  name: string;
  serviceGroup: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  discountPercent: number;
  cadence?: string;
  includedServices: string[];
  bonusFeatures: string[];
  expiresAt: string;
  featured: boolean;
  active: boolean;
}

export interface QuotationItem {
  description: string;
  qty: number;
  rate: number;
}

export interface QuotationRecord {
  id: string;
  code: string;
  clientId: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  title: string;
  items: QuotationItem[];
  discount: number;
  taxPercent?: number;
  status: "Draft" | "Sent" | "Accepted" | "Declined" | "Converted";
  validUntil: string;
  notes: string;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  number: string;
  clientId: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  projectId: string;
  items: QuotationItem[];
  discount: number;
  taxPercent: number;
  advancePaid: number;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod;
  paymentDetails?: string;
  paymentLink?: string;
  issueDate: string;
  dueDate: string;
  paidDate: string;
  notes: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  clientId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  date: string;
  type: "Advance" | "Balance" | "Full" | "Refund";
  notes: string;
}

export interface ExpenseRecord {
  id: string;
  category: "Editor Payout" | "Software" | "Hardware" | "Marketing" | "Storage" | "Other";
  vendor: string;
  description: string;
  amount: number;
  date: string;
  editorId: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  discountType: "Percent" | "Fixed";
  value: number;
  minOrder: number;
  usageCount: number;
  maxUses: number;
  expiresAt: string;
  active: boolean;
}

export interface PortfolioRecord {
  id: string;
  title: string;
  category: string;
  clientName: string;
  editorName: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  beforeAfterNote: string;
  tools: string[];
  featured: boolean;
  published: boolean;
  publishedAt: string;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  category: AssetCategory;
  projectId: string;
  sizeMB: number;
  format: string;
  version: number;
  url: string;
  uploadedBy: string;
  uploadedAt: string;
  access: "Internal" | "Client Shared" | "Public";
}

export interface RevisionRecord {
  id: string;
  projectId: string;
  revisionNumber: number;
  timestamp: string;
  clientComment: string;
  editorResponse: string;
  attachmentLabel: string;
  status: "Open" | "In Progress" | "Resolved" | "Approved" | "Rejected";
  createdAt: string;
}

export interface TestimonialRecord {
  id: string;
  clientName: string;
  role: string;
  projectName: string;
  review: string;
  rating: number;
  approved: boolean;
  displayed: boolean;
  createdAt: string;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  specialty: string;
  availability: "Available" | "Busy" | "Overbooked" | "On Leave";
  capacityPercent: number;
  hourlyRate: number;
  completedProjects: number;
  onTimeRate: number;
  tools: string[];
  location: string;
  joinedAt: string;
}

export interface RolePermissionMatrix {
  role: TeamRole;
  description: string;
  isSystem?: boolean;
  permissions: Record<string, boolean>;
}

export interface PermissionDefinition {
  key: string;
  label: string;
  group: "Overview" | "Business" | "Sales & Finance" | "Creative" | "Team" | "Website" | "System";
  description: string;
}

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  { key: "dashboard", label: "Dashboard", group: "Overview", description: "View studio KPIs, revenue, and deadlines" },
  { key: "analytics", label: "Analytics", group: "Overview", description: "Access revenue charts and service breakdown" },
  { key: "activity", label: "Activity Logs", group: "Overview", description: "Inspect studio audit trail and exports" },
  { key: "leads", label: "Leads & CRM", group: "Business", description: "Manage incoming leads and follow-ups" },
  { key: "clients", label: "Clients", group: "Business", description: "View and edit client accounts and notes" },
  { key: "projects", label: "Projects", group: "Business", description: "Manage editing pipeline and deliveries" },
  { key: "orders", label: "Orders & Bookings", group: "Business", description: "Approve and track service bookings" },
  { key: "tasks", label: "Tasks & Workflow", group: "Business", description: "Assign and update internal tasks" },
  { key: "messages", label: "Messages & Support", group: "Business", description: "Reply to client portal threads" },
  { key: "services", label: "Services & Packages", group: "Sales & Finance", description: "Configure pricing, packages, and coupons" },
  { key: "finance", label: "Invoices & Payments", group: "Sales & Finance", description: "Create quotations, invoices, and expenses" },
  { key: "portfolio", label: "Portfolio & Vault", group: "Creative", description: "Manage published showcase items" },
  { key: "assets", label: "Assets & Revisions", group: "Creative", description: "Upload deliverables and resolve feedback" },
  { key: "team", label: "Team & Workload", group: "Team", description: "Add editors, rates, and monitor capacity" },
  { key: "roles", label: "Roles & Permissions", group: "Team", description: "Create, edit, and assign access roles" },
  { key: "cms", label: "Website & Content", group: "Website", description: "Edit site builder, pages, blog, and SEO" },
  { key: "settings", label: "System Settings", group: "System", description: "Manage integrations, security, and defaults" },
];

export interface WebsiteContentState {
  announcementBar: string;
  announcementEnabled: boolean;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  aboutHeading: string;
  aboutBody: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  footerTagline: string;
  socialInstagram: string;
  socialYoutube: string;
  socialDiscord: string;
  socialTwitter: string;
  faqs: { id: string; question: string; answer: string }[];
  publishedAt: string;
  hasUnpublishedChanges: boolean;
}

export interface BlogPostRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  status: "Draft" | "Published";
  updatedAt: string;
}

export interface ContactSubmissionRecord {
  id: string;
  name: string;
  email: string;
  service: string;
  budget: string;
  message: string;
  status: "Unread" | "Read" | "Replied" | "Converted";
  submittedAt: string;
}

export interface SeoEntryRecord {
  id: string;
  pagePath: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  robots: "index, follow" | "noindex, nofollow";
  ogImage?: string;
  canonicalUrl?: string;
}

export interface RedirectEntryRecord {
  id: string;
  fromPath: string;
  toPath: string;
  type: 301 | 302;
  active: boolean;
}

export interface NotificationRecord {
  id: string;
  title: string;
  detail: string;
  category: "Lead" | "Order" | "Payment" | "Deadline" | "Revision" | "Approval" | "Task" | "Contact";
  timestamp: string;
  read: boolean;
  href: string;
}

export interface IntegrationRecord {
  id: string;
  name: string;
  category: "Messaging" | "Storage" | "Analytics" | "Payments" | "Social";
  description: string;
  configured: boolean;
  envKey: string;
  endpointLabel: string;
  notes: string;
}

export interface ActivityLogRecord {
  id: string;
  actor: string;
  action: string;
  entity: string;
  timestamp: string;
  category: "CRM" | "Project" | "Finance" | "Team" | "CMS" | "System";
}

export interface GeneralSettingsState {
  studioName: string;
  tagline: string;
  ownerName: string;
  ownerEmail: string;
  currency: "INR" | "USD";
  timezone: string;
  defaultAdvancePercent: number;
  defaultTaxPercent: number;
  discordRoleId: string;
  allowedAdminIds: string;
  sessionTimeoutHours: number;
  notifyNewLead: boolean;
  notifyNewOrder: boolean;
  notifyPayment: boolean;
  notifyDeadline: boolean;
  notifyRevision: boolean;
}

export interface AdminState {
  leads: Lead[];
  clients: ClientRecord[];
  projects: ProjectRecord[];
  orders: OrderRecord[];
  tasks: TaskRecord[];
  threads: MessageThread[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  quotations: QuotationRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  coupons: CouponRecord[];
  portfolio: PortfolioRecord[];
  assets: MediaAssetRecord[];
  revisions: RevisionRecord[];
  testimonials: TestimonialRecord[];
  team: TeamMemberRecord[];
  roles: RolePermissionMatrix[];
  website: WebsiteContentState;
  blog: BlogPostRecord[];
  contacts: ContactSubmissionRecord[];
  seo: SeoEntryRecord[];
  redirects: RedirectEntryRecord[];
  notifications: NotificationRecord[];
  integrations: IntegrationRecord[];
  activity: ActivityLogRecord[];
  settings: GeneralSettingsState;
  activePortalClientId: string;
}
