"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLogs, charities, media, memorials, payments, reports, siteContent, subscriptions, supportMessages, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { cleanText } from "@/lib/security";
import { removeMediaFile } from "@/lib/storage";

async function audit(actorId: string, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) {
  await db.insert(auditLogs).values({ actorId, action, entityType, entityId, metadata });
}

export async function setUserStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const mode = cleanText(formData.get("mode"), 20);
  if (id === admin.id) return;
  if (!["active", "suspended"].includes(mode)) return;
  await db.update(users).set({ status: mode as "active" | "suspended", updatedAt: new Date() }).where(eq(users.id, id));
  await audit(admin.id, `user.${mode}`, "user", id);
  revalidatePath("/admin/users");
}

export async function setUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const role = cleanText(formData.get("role"), 20);
  if (id === admin.id || !["user", "admin"].includes(role)) return;
  await db.update(users).set({ role: role as "user" | "admin", updatedAt: new Date() }).where(eq(users.id, id));
  await audit(admin.id, `user.role.${role}`, "user", id);
  revalidatePath("/admin/users");
}

export async function adminMemorialAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const mode = cleanText(formData.get("mode"), 20);
  if (mode === "delete") {
    const files = await db.select({ key: media.storageKey }).from(media).where(eq(media.memorialId, id));
    await Promise.all(files.map((file) => removeMediaFile(file.key)));
    await db.delete(memorials).where(eq(memorials.id, id));
  } else if (["draft", "published", "archived"].includes(mode)) {
    await db.update(memorials).set({ status: mode as "draft" | "published" | "archived", updatedAt: new Date() }).where(eq(memorials.id, id));
  }
  await audit(admin.id, `memorial.${mode}`, "memorial", id);
  revalidatePath("/admin/memorials");
}

export async function resolveReportAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const status = cleanText(formData.get("status"), 20);
  const hide = cleanText(formData.get("hide"), 10) === "yes";
  if (!["reviewing", "resolved", "rejected"].includes(status)) return;
  const [report] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!report) return;
  await db.update(reports).set({ status: status as "reviewing" | "resolved" | "rejected", resolution: cleanText(formData.get("resolution"), 1000), resolvedAt: new Date(), resolvedBy: admin.id }).where(eq(reports.id, id));
  if (hide) await db.update(memorials).set({ status: "archived", updatedAt: new Date() }).where(eq(memorials.id, report.memorialId));
  await audit(admin.id, `report.${status}`, "report", id, { hide });
  revalidatePath("/admin/reports");
}

export async function confirmPaymentAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const decision = cleanText(formData.get("decision"), 20);
  const [payment] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  if (!payment || payment.status !== "pending") return;
  if (decision === "fail") {
    await db.update(payments).set({ status: "failed", updatedAt: new Date() }).where(eq(payments.id, id));
    if (payment.subscriptionId) await db.update(subscriptions).set({ status: "cancelled", updatedAt: new Date() }).where(eq(subscriptions.id, payment.subscriptionId));
    await audit(admin.id, "payment.failed", "payment", id);
  } else if (decision === "paid") {
    await db.transaction(async (tx) => {
      await tx.update(payments).set({ status: "paid", paidAt: new Date(), updatedAt: new Date() }).where(eq(payments.id, id));
      if (payment.subscriptionId) {
        const [subscription] = await tx.select().from(subscriptions).where(eq(subscriptions.id, payment.subscriptionId)).limit(1);
        if (subscription) {
          await tx.update(subscriptions).set({ status: "expired", updatedAt: new Date() }).where(eq(subscriptions.userId, payment.userId));
          const periodEnd = subscription.interval === "lifetime" ? null : new Date(Date.now() + (subscription.interval === "yearly" ? 365 : 30) * 86400000);
          await tx.update(subscriptions).set({ status: "active", currentPeriodEnd: periodEnd, updatedAt: new Date() }).where(eq(subscriptions.id, subscription.id));
        }
      }
    });
    await audit(admin.id, "payment.paid", "payment", id, { amount: payment.amount });
  }
  revalidatePath("/admin/payments");
}

export async function verifyCharityAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const verified = cleanText(formData.get("verified"), 10) === "yes";
  await db.update(charities).set({ verified }).where(eq(charities.id, id));
  await audit(admin.id, verified ? "charity.verify" : "charity.unverify", "charity", id);
  revalidatePath("/admin/content");
}

export async function savePaymentSettingsAction(formData: FormData) {
  const admin = await requireAdmin();
  const value = {
    instapay: cleanText(formData.get("instapay"), 120),
    wallet: cleanText(formData.get("wallet"), 80),
    instructions: cleanText(formData.get("instructions"), 1500),
  };
  await db.insert(siteContent).values({ key: "payment_settings", value, updatedBy: admin.id, updatedAt: new Date() }).onConflictDoUpdate({ target: siteContent.key, set: { value, updatedBy: admin.id, updatedAt: new Date() } });
  await audit(admin.id, "settings.payments", "site_content", "payment_settings");
  revalidatePath("/admin/content");
}

export async function savePlatformSettingsAction(formData: FormData) {
  const admin = await requireAdmin();
  const themes = formData.getAll("themes").map((item) => cleanText(item, 20)).filter((item) => ["oasis", "clay", "night", "paper"].includes(item));
  const defaultTheme = cleanText(formData.get("defaultTheme"), 20);
  const value = {
    announcement: cleanText(formData.get("announcement"), 300),
    supportEmail: cleanText(formData.get("supportEmail"), 160),
    registrationOpen: formData.get("registrationOpen") === "on",
    themes: themes.length ? themes : ["oasis"],
    defaultTheme: ["oasis", "clay", "night", "paper"].includes(defaultTheme) ? defaultTheme : "oasis",
  };
  await db.insert(siteContent).values({ key: "platform_settings", value, updatedBy: admin.id, updatedAt: new Date() }).onConflictDoUpdate({ target: siteContent.key, set: { value, updatedBy: admin.id, updatedAt: new Date() } });
  await audit(admin.id, "settings.platform", "site_content", "platform_settings");
  revalidatePath("/admin/content");
}

export async function closeSupportAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = cleanText(formData.get("id"), 50);
  const status = cleanText(formData.get("status"), 10) === "open" ? "open" : "closed";
  await db.update(supportMessages).set({ status }).where(eq(supportMessages.id, id));
  await audit(admin.id, `support.${status}`, "support", id);
  revalidatePath("/admin/support");
}

export async function bulkExpireSubscriptionsAction() {
  const admin = await requireAdmin();
  await db.update(subscriptions).set({ status: "expired", updatedAt: new Date() }).where(eq(subscriptions.status, "past_due"));
  await audit(admin.id, "subscriptions.expire_past_due", "subscription", "bulk");
  revalidatePath("/admin/payments");
}

export async function deleteAuditLogsAction() {
  const admin = await requireAdmin();
  await db.delete(auditLogs).where(inArray(auditLogs.action, ["auth.login"]));
  await audit(admin.id, "audit.cleanup", "audit", "login");
  revalidatePath("/admin/audit");
}