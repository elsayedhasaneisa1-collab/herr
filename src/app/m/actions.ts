"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { memorials, posts, reports } from "@/db/schema";
import { getRequestIp, hashIp, rateLimit, cleanText } from "@/lib/security";
import { storeAudio } from "@/lib/storage";
import { notifyMemorialManagers } from "@/lib/push";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/app/auth/actions";

const allowedKinds = ["prayer", "memory", "condolence"] as const;

export async function submitContributionAction(_: ActionState, formData: FormData): Promise<ActionState> {
  if (cleanText(formData.get("website"), 100)) return { success: "وصلت مشاركتك إلى الأسرة للمراجعة." };
  const slug = cleanText(formData.get("slug"), 100);
  const authorName = cleanText(formData.get("authorName"), 80);
  const authorEmail = cleanText(formData.get("authorEmail"), 160).toLowerCase();
  const kind = cleanText(formData.get("kind"), 20) as (typeof allowedKinds)[number];
  const content = cleanText(formData.get("content"), 4000);
  if (!allowedKinds.includes(kind)) return { error: "اختر نوع المشاركة." };
  if (authorName.length < 2) return { error: "اكتب اسمك حتى تعرف الأسرة صاحب الذكرى." };
  if (authorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail)) return { error: "صيغة البريد غير صحيحة." };
  if (content.length < 3) return { error: "اكتب دعاءً أو رسالة قصيرة أولًا." };
  const [memorial] = await db.select().from(memorials).where(and(eq(memorials.slug, slug), eq(memorials.status, "published"))).limit(1);
  if (!memorial || memorial.visibility === "private") return { error: "الصفحة غير متاحة للمشاركة حاليًا." };
  if (kind === "prayer" && !memorial.allowPrayers) return { error: "الدعاء غير متاح في هذه الصفحة." };
  if (kind === "memory" && !memorial.allowMemories) return { error: "إضافة الذكريات غير متاحة حاليًا." };
  if (kind === "condolence" && !memorial.allowCondolences) return { error: "رسائل التعزية غير متاحة حاليًا." };
  const ip = await getRequestIp();
  if (!(await rateLimit(`contribute:${hashIp(ip)}:${memorial.id}`, 6, 3600))) return { error: "وصلت مشاركات كثيرة من جهازك. يمكنك المحاولة بعد ساعة." };
  let audioMediaId: string | null = null;
  const audio = formData.get("audio");
  if (audio instanceof File && audio.size) {
    if (kind !== "memory") return { error: "يمكن إرفاق الصوت مع الذكرى فقط." };
    try {
      const stored = await storeAudio(audio, memorial.id, null, "pending");
      audioMediaId = stored?.id ?? null;
    } catch (error) {
      return { error: error instanceof Error ? error.message : "تعذر رفع التسجيل." };
    }
  }
  await db.insert(posts).values({
    memorialId: memorial.id,
    authorName,
    authorEmail: authorEmail || null,
    kind,
    content,
    audioMediaId,
    status: memorial.moderationRequired ? "pending" : "approved",
    ipHash: hashIp(ip),
  });
  if (memorial.moderationRequired) {
    await notifyMemorialManagers(memorial.id, {
      title: kind === "prayer" ? "دعاء جديد ينتظر المراجعة" : kind === "memory" ? "ذكرى جديدة تنتظر المراجعة" : "رسالة تعزية جديدة",
      body: `${authorName} شارك في صفحة ${memorial.fullName}`,
      url: `/dashboard/memorials/${memorial.id}?tab=moderation`,
      tag: `contribution-${memorial.id}`,
    }).catch(() => undefined);
  } else {
    revalidatePath(`/m/${memorial.slug}`);
  }
  return { success: memorial.moderationRequired ? "وصلت مشاركتك إلى الأسرة. لن تظهر قبل مراجعتها." : "تمت إضافة مشاركتك إلى الصفحة. شكرًا لك." };
}

export async function reportMemorialAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const slug = cleanText(formData.get("slug"), 100);
  const reason = cleanText(formData.get("reason"), 100);
  const details = cleanText(formData.get("details"), 2000);
  const reporterName = cleanText(formData.get("reporterName"), 80);
  const reporterEmail = cleanText(formData.get("reporterEmail"), 160);
  if (reason.length < 3 || details.length < 10) return { error: "اختر سببًا واكتب تفاصيل تساعدنا على المراجعة." };
  if (reporterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) return { error: "صيغة البريد غير صحيحة." };
  const [memorial] = await db.select({ id: memorials.id }).from(memorials).where(eq(memorials.slug, slug)).limit(1);
  if (!memorial) return { error: "الصفحة غير موجودة." };
  const ip = await getRequestIp();
  if (!(await rateLimit(`report:${hashIp(ip)}`, 4, 86400))) return { error: "تم إرسال بلاغات كثيرة اليوم. حاول لاحقًا أو راسل الدعم." };
  await db.insert(reports).values({ memorialId: memorial.id, reporterName, reporterEmail, reason, details, status: "open" });
  return { success: "تم تسجيل البلاغ للمراجعة. لن ننشر بياناتك مع صاحب الصفحة." };
}