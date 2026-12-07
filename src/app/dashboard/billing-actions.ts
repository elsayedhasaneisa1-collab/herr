"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLogs, payments, plans, siteContent, subscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createReference } from "@/lib/utils";
import { cleanText } from "@/lib/security";
import type { ActionState } from "@/app/auth/actions";

export type PaymentSettings = { instapay?: string; wallet?: string; instructions?: string };

export async function getPaymentSettings(): Promise<PaymentSettings> {
  const [row] = await db.select().from(siteContent).where(eq(siteContent.key, "payment_settings")).limit(1);
  return (row?.value as PaymentSettings | undefined) ?? {};
}

export async function requestPlanAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجل الدخول أولًا." };
  const planCode = cleanText(formData.get("plan"), 30);
  const interval = cleanText(formData.get("interval"), 20);
  const method = cleanText(formData.get("method"), 20);
  if (!["monthly", "yearly", "lifetime"].includes(interval) || !["instapay", "wallet"].includes(method)) return { error: "اختر الباقة ووسيلة الدفع." };
  const [plan] = await db.select().from(plans).where(and(eq(plans.code, planCode), eq(plans.active, true))).limit(1);
  if (!plan || plan.code === "free") return { error: "الباقة غير متاحة." };
  const settings = await getPaymentSettings();
  if ((method === "instapay" && !settings.instapay) || (method === "wallet" && !settings.wallet)) {
    return { error: "وسيلة الدفع هذه غير مُفعّلة بعد. يمكنك الاستمرار بالباقة المجانية أو التواصل مع الدعم." };
  }
  const amount = interval === "monthly" ? plan.monthlyPrice : interval === "yearly" ? plan.yearlyPrice : plan.lifetimePrice;
  const reference = createReference("SR");
  const [subscription] = await db.insert(subscriptions).values({ userId: user.id, planId: plan.id, interval: interval as "monthly" | "yearly" | "lifetime", status: "pending", provider: "manual" }).returning();
  await db.insert(payments).values({ userId: user.id, subscriptionId: subscription.id, amount, method, provider: "manual", reference, status: "pending", metadata: { plan: plan.code, interval } });
  await db.insert(auditLogs).values({ actorId: user.id, action: "payment.request", entityType: "payment", entityId: reference, metadata: { amount, plan: plan.code, interval, method } });
  revalidatePath("/dashboard/billing");
  const destination = method === "instapay" ? settings.instapay : settings.wallet;
  return { success: `رقم العملية: ${reference}. حوّل ${amount} جنيه إلى ${destination} ثم اكتب الرقم في رسالة التحويل. سيراجع الفريق العملية ويفعّل الباقة.` };
}

export async function cancelSubscriptionAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const id = cleanText(formData.get("id"), 50);
  const [subscription] = await db.select().from(subscriptions).where(and(eq(subscriptions.id, id), eq(subscriptions.userId, user.id))).limit(1);
  if (!subscription) return;
  await db.update(subscriptions).set({ status: "cancelled", updatedAt: new Date() }).where(eq(subscriptions.id, id));
  await db.insert(auditLogs).values({ actorId: user.id, action: "subscription.cancel", entityType: "subscription", entityId: id });
  revalidatePath("/dashboard/billing");
}

export async function latestSubscription(userId: string) {
  return db.select({ subscription: subscriptions, plan: plans }).from(subscriptions).innerJoin(plans, eq(plans.id, subscriptions.planId)).where(eq(subscriptions.userId, userId)).orderBy(desc(subscriptions.createdAt)).limit(5);
}

export async function paymentHistory(userId: string) {
  return db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt)).limit(20);
}