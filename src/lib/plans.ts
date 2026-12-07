import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { memorials, plans, subscriptions } from "@/db/schema";

export const DEFAULT_PLANS = [
  {
    code: "free",
    name: "بذرة",
    description: "صفحة كريمة تحفظ الاسم والسيرة والدعاء دون موعد انتهاء.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    lifetimePrice: 0,
    features: ["صفحة تذكارية واحدة", "25 صورة و50 ميجابايت", "دعاء ورسائل بعد المراجعة", "رابط مخصص وQR ثابت", "طباعة وتصدير PDF"],
    limits: { memorials: 1, photos: 25, storageMb: 50, audio: 0, familyMembers: 0 },
    sortOrder: 1,
  },
  {
    code: "legacy",
    name: "سيرة",
    description: "للأسرة التي تريد أرشيفًا أعمق وتصميمًا أكثر خصوصية.",
    monthlyPrice: 39,
    yearlyPrice: 299,
    lifetimePrice: 990,
    features: ["3 صفحات تذكارية", "500 ميجابايت للصور والصوت", "الخط الزمني والتسجيلات الصوتية", "تصميمات فاخرة وتخصيص الخطوط", "نسخ احتياطية وتصدير الأرشيف"],
    limits: { memorials: 3, photos: 500, storageMb: 500, audio: 20, familyMembers: 3 },
    sortOrder: 2,
  },
  {
    code: "family",
    name: "عائلة",
    description: "مساحة مشتركة متعددة الأجيال، بإدارة وصلاحيات واضحة.",
    monthlyPrice: 79,
    yearlyPrice: 599,
    lifetimePrice: 1990,
    features: ["15 صفحة وصفحة عائلية", "5 جيجابايت للذكريات", "دعوة أفراد العائلة وتحديد الصلاحيات", "ربط الصفحات ونقل الملكية", "نسخ احتياطي وأولوية دعم"],
    limits: { memorials: 15, photos: 5000, storageMb: 5000, audio: 200, familyMembers: 25 },
    sortOrder: 3,
  },
];

export async function ensurePlans() {
  const existing = await db.select({ id: plans.id }).from(plans).limit(1);
  if (existing.length) return;
  await db.insert(plans).values(DEFAULT_PLANS);
}

export async function getUserPlan(userId: string) {
  await ensurePlans();
  const [active] = await db
    .select({ plan: plans, subscription: subscriptions })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.status, "active"),
        sql`(${subscriptions.currentPeriodEnd} IS NULL OR ${subscriptions.currentPeriodEnd} > NOW())`,
      ),
    )
    .orderBy(desc(subscriptions.createdAt))
    .limit(1);
  if (active) return active.plan;
  const [free] = await db.select().from(plans).where(eq(plans.code, "free")).limit(1);
  return free;
}

export async function canCreateMemorial(userId: string) {
  const plan = await getUserPlan(userId);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(memorials)
    .where(eq(memorials.ownerId, userId));
  return count < Number(plan.limits.memorials ?? 1);
}