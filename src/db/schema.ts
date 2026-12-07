import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["user", "admin"] }).default("user").notNull(),
    avatarUrl: text("avatar_url"),
    phone: text("phone"),
    locale: text("locale").default("ar").notNull(),
    status: text("status", { enum: ["active", "suspended"] }).default("active").notNull(),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt,
  },
  (table) => [
    uniqueIndex("sessions_token_unique").on(table.tokenHash),
    index("sessions_user_idx").on(table.userId),
    index("sessions_expiry_idx").on(table.expiresAt),
  ],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt,
  },
  (table) => [uniqueIndex("password_reset_token_unique").on(table.tokenHash)],
);

export const families = pgTable(
  "families",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    visibility: text("visibility", { enum: ["public", "unlisted", "private"] }).default("unlisted").notNull(),
    coverUrl: text("cover_url"),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("families_slug_unique").on(table.slug),
    index("families_owner_idx").on(table.ownerId),
  ],
);

export const familyMembers = pgTable(
  "family_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    familyId: uuid("family_id").references(() => families.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role", { enum: ["owner", "editor", "viewer"] }).default("viewer").notNull(),
    status: text("status", { enum: ["invited", "active", "revoked"] }).default("invited").notNull(),
    inviteTokenHash: text("invite_token_hash"),
    invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("family_member_email_unique").on(table.familyId, table.email),
    index("family_member_user_idx").on(table.userId),
  ],
);

export const memorials = pgTable(
  "memorials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    familyId: uuid("family_id").references(() => families.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    fullName: text("full_name").notNull(),
    epitaph: text("epitaph"),
    birthDate: date("birth_date"),
    deathDate: date("death_date"),
    birthPlace: text("birth_place"),
    deathPlace: text("death_place"),
    biography: text("biography"),
    legacy: text("legacy"),
    portraitUrl: text("portrait_url"),
    coverUrl: text("cover_url"),
    theme: text("theme", { enum: ["oasis", "clay", "night", "paper"] }).default("oasis").notNull(),
    visibility: text("visibility", { enum: ["public", "unlisted", "private"] }).default("unlisted").notNull(),
    status: text("status", { enum: ["draft", "published", "archived"] }).default("draft").notNull(),
    noIndex: boolean("no_index").default(true).notNull(),
    allowPrayers: boolean("allow_prayers").default(true).notNull(),
    allowMemories: boolean("allow_memories").default(true).notNull(),
    allowCondolences: boolean("allow_condolences").default(true).notNull(),
    moderationRequired: boolean("moderation_required").default(true).notNull(),
    createdAt,
    updatedAt,
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("memorials_slug_unique").on(table.slug),
    index("memorials_owner_idx").on(table.ownerId),
    index("memorials_family_idx").on(table.familyId),
    index("memorials_public_idx").on(table.status, table.visibility, table.publishedAt),
  ],
);

export const familyMemorials = pgTable(
  "family_memorials",
  {
    familyId: uuid("family_id").references(() => families.id, { onDelete: "cascade" }).notNull(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.familyId, table.memorialId] })],
);

export const memorialRedirects = pgTable(
  "memorial_redirects",
  {
    oldSlug: text("old_slug").primaryKey(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    createdAt,
  },
  (table) => [index("memorial_redirect_memorial_idx").on(table.memorialId)],
);

export const media = pgTable(
  "media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    uploaderId: uuid("uploader_id").references(() => users.id, { onDelete: "set null" }),
    kind: text("kind", { enum: ["image", "audio"] }).notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    alt: text("alt"),
    status: text("status", { enum: ["approved", "pending", "rejected"] }).default("approved").notNull(),
    createdAt,
  },
  (table) => [index("media_memorial_idx").on(table.memorialId, table.status)],
);

export const timelineEvents = pgTable(
  "timeline_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    title: text("title").notNull(),
    description: text("description"),
    eventDate: date("event_date"),
    yearLabel: text("year_label"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt,
  },
  (table) => [index("timeline_memorial_idx").on(table.memorialId, table.sortOrder)],
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    authorName: text("author_name").notNull(),
    authorEmail: text("author_email"),
    kind: text("kind", { enum: ["prayer", "memory", "condolence", "story"] }).notNull(),
    content: text("content").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected"] }).default("pending").notNull(),
    audioMediaId: uuid("audio_media_id").references(() => media.id, { onDelete: "set null" }),
    ipHash: text("ip_hash"),
    createdAt,
    moderatedAt: timestamp("moderated_at", { withTimezone: true }),
    moderatedBy: uuid("moderated_by").references(() => users.id, { onDelete: "set null" }),
  },
  (table) => [
    index("posts_memorial_status_idx").on(table.memorialId, table.status, table.createdAt),
    index("posts_moderation_idx").on(table.status, table.createdAt),
  ],
);

export const charities = pgTable(
  "charities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    title: text("title").notNull(),
    description: text("description"),
    organization: text("organization").notNull(),
    externalUrl: text("external_url"),
    verified: boolean("verified").default(false).notNull(),
    createdAt,
  },
  (table) => [index("charities_memorial_idx").on(table.memorialId)],
);

export const plans = pgTable(
  "plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    monthlyPrice: integer("monthly_price").default(0).notNull(),
    yearlyPrice: integer("yearly_price").default(0).notNull(),
    lifetimePrice: integer("lifetime_price").default(0).notNull(),
    currency: text("currency").default("EGP").notNull(),
    features: jsonb("features").$type<string[]>().default([]).notNull(),
    limits: jsonb("limits").$type<Record<string, number>>().default({}).notNull(),
    active: boolean("active").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("plans_code_unique").on(table.code)],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    planId: uuid("plan_id").references(() => plans.id, { onDelete: "restrict" }).notNull(),
    status: text("status", { enum: ["pending", "active", "past_due", "cancelled", "expired"] }).default("pending").notNull(),
    interval: text("interval", { enum: ["monthly", "yearly", "lifetime"] }).notNull(),
    provider: text("provider").default("manual").notNull(),
    providerRef: text("provider_ref"),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (table) => [index("subscriptions_user_idx").on(table.userId, table.status)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    subscriptionId: uuid("subscription_id").references(() => subscriptions.id, { onDelete: "set null" }),
    amount: integer("amount").notNull(),
    currency: text("currency").default("EGP").notNull(),
    status: text("status", { enum: ["pending", "paid", "failed", "refunded"] }).default("pending").notNull(),
    method: text("method").notNull(),
    provider: text("provider").default("manual").notNull(),
    providerRef: text("provider_ref"),
    reference: text("reference").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("payments_reference_unique").on(table.reference),
    index("payments_user_idx").on(table.userId, table.createdAt),
    index("payments_status_idx").on(table.status, table.createdAt),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    reporterName: text("reporter_name"),
    reporterEmail: text("reporter_email"),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status", { enum: ["open", "reviewing", "resolved", "rejected"] }).default("open").notNull(),
    resolution: text("resolution"),
    createdAt,
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
  },
  (table) => [index("reports_status_idx").on(table.status, table.createdAt)],
);

export const supportMessages = pgTable("support_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status", { enum: ["open", "closed"] }).default("open").notNull(),
  createdAt,
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    ipHash: text("ip_hash"),
    createdAt,
  },
  (table) => [index("audit_actor_idx").on(table.actorId, table.createdAt)],
);

export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().default({}).notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt,
});

export const backups = pgTable(
  "backups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    memorialId: uuid("memorial_id").references(() => memorials.id, { onDelete: "cascade" }).notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    createdAt,
  },
  (table) => [index("backups_memorial_idx").on(table.memorialId, table.createdAt)],
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt,
  },
  (table) => [uniqueIndex("push_subscription_endpoint_unique").on(table.endpoint), index("push_subscription_user_idx").on(table.userId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").default(0).notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});