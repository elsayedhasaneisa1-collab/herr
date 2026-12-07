"use server";

import { randomBytes } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { auditLogs, charities, media, memorialRedirects, memorials, posts, timelineEvents } from "@/db/schema";
import { canManageMemorial } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { createMemorialBackup } from "@/lib/backup";
import { canCreateMemorial } from "@/lib/plans";
import { cleanText, getRequestIp, hashIp, rateLimit, slugify } from "@/lib/security";
import { removeMediaFile, storeAudio, storeImage } from "@/lib/storage";
import type { ActionState } from "@/app/auth/actions";

function formValues(formData: FormData) {
  const theme = cleanText(formData.get("theme"), 20);
  const visibility = cleanText(formData.get("visibility"), 20);
  return {
    fullName: cleanText(formData.get("fullName"), 140),
    slug: slugify(cleanText(formData.get("slug"), 90)),
    epitaph: cleanText(formData.get("epitaph"), 280),
    birthDate: cleanText(formData.get("birthDate"), 10) || null,
    deathDate: cleanText(formData.get("deathDate"), 10) || null,
    birthPlace: cleanText(formData.get("birthPlace"), 120),
    deathPlace: cleanText(formData.get("deathPlace"), 120),
    biography: cleanText(formData.get("biography"), 12000),
    legacy: cleanText(formData.get("legacy"), 8000),
    theme: (["oasis", "clay", "night", "paper"].includes(theme) ? theme : "oasis") as "oasis" | "clay" | "night" | "paper",
    visibility: (["public", "unlisted", "private"].includes(visibility) ? visibility : "unlisted") as "public" | "unlisted" | "private",
    allowPrayers: formData.get("allowPrayers") === "on",
    allowMemories: formData.get("allowMemories") === "on",
    allowCondolences: formData.get("allowCondolences") === "on",
    moderationRequired: formData.get("moderationRequired") === "on",
  };
}

async function uniqueSlug(requested: string, ignoreId?: string) {
  let slug = requested;
  for (let attempt = 0; attempt < 5; attempt++) {
    const [existing] = await db.select({ id: memorials.id }).from(memorials).where(eq(memorials.slug, slug)).limit(1);
    if (!existing || existing.id === ignoreId) return slug;
    slug = `${requested.slice(0, 60)}-${randomBytes(2).toString("hex")}`;
  }
  return `${requested.slice(0, 60)}-${randomBytes(4).toString("hex")}`;
}

export async function createMemorialAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة. سجل الدخول مرة أخرى." };
  const values = formValues(formData);
  if (values.fullName.length < 3) return { error: "اكتب اسم الفقيد كاملًا." };
  if (values.birthDate && values.deathDate && values.deathDate < values.birthDate) return { error: "تاريخ الوفاة لا يمكن أن يسبق تاريخ الميلاد." };
  if (!(await canCreateMemorial(user.id))) return { error: "وصلت إلى عدد الصفحات في باقتك. يمكنك ترقية الباقة دون حذف أي ذكرى." };
  const ip = await getRequestIp();
  if (!(await rateLimit(`create-memorial:${user.id}`, 10, 3600))) return { error: "تم إنشاء صفحات كثيرة خلال وقت قصير. حاول لاحقًا." };
  const publish = formData.get("publish") === "on";
  const [memorial] = await db
    .insert(memorials)
    .values({
      ...values,
      slug: await uniqueSlug(values.slug || slugify(values.fullName)),
      ownerId: user.id,
      status: publish ? "published" : "draft",
      noIndex: values.visibility !== "public",
      publishedAt: publish ? new Date() : null,
    })
    .returning();
  try {
    const portrait = formData.get("portrait");
    if (portrait instanceof File && portrait.size) {
      const image = await storeImage(portrait, memorial.id, user.id);
      if (image) await db.update(memorials).set({ portraitUrl: `/api/media/${image.id}` }).where(eq(memorials.id, memorial.id));
    }
    const cover = formData.get("cover");
    if (cover instanceof File && cover.size) {
      const image = await storeImage(cover, memorial.id, user.id);
      if (image) await db.update(memorials).set({ coverUrl: `/api/media/${image.id}` }).where(eq(memorials.id, memorial.id));
    }
  } catch (error) {
    await db.delete(memorials).where(eq(memorials.id, memorial.id));
    return { error: error instanceof Error ? error.message : "تعذر رفع الصورة." };
  }
  const memoryTitle = cleanText(formData.get("memoryTitle"), 180);
  if (memoryTitle.length >= 2) {
    await db.insert(timelineEvents).values({
      memorialId: memorial.id,
      title: memoryTitle,
      description: cleanText(formData.get("memoryDescription"), 1800),
      eventDate: cleanText(formData.get("memoryDate"), 10) || null,
      yearLabel: cleanText(formData.get("memoryYear"), 30),
      sortOrder: 0,
    });
  }
  await db.insert(auditLogs).values({ actorId: user.id, action: "memorial.create", entityType: "memorial", entityId: memorial.id, ipHash: hashIp(ip) });
  revalidatePath("/dashboard");
  return { success: "تم إنشاء الصفحة وحفظها.", redirectTo: `/dashboard/memorials/${memorial.id}?created=1` };
}

export async function updateMemorialAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة." };
  const id = cleanText(formData.get("id"), 50);
  if (!(await canManageMemorial(user.id, id))) return { error: "ليست لديك صلاحية تعديل هذه الصفحة." };
  const [current] = await db.select().from(memorials).where(eq(memorials.id, id)).limit(1);
  if (!current) return { error: "الصفحة غير موجودة." };
  const values = formValues(formData);
  if (values.fullName.length < 3) return { error: "اسم الفقيد مطلوب." };
  if (values.birthDate && values.deathDate && values.deathDate < values.birthDate) return { error: "تاريخ الوفاة لا يمكن أن يسبق تاريخ الميلاد." };
  const slug = await uniqueSlug(values.slug || slugify(values.fullName), id);
  await db.transaction(async (tx) => {
    if (slug !== current.slug) {
      await tx.insert(memorialRedirects).values({ oldSlug: current.slug, memorialId: id }).onConflictDoNothing();
    }
    await tx.update(memorials).set({ ...values, slug, noIndex: values.visibility !== "public", updatedAt: new Date() }).where(eq(memorials.id, id));
  });
  const portrait = formData.get("portrait");
  if (portrait instanceof File && portrait.size) {
    try {
      const image = await storeImage(portrait, id, user.id);
      if (image) await db.update(memorials).set({ portraitUrl: `/api/media/${image.id}` }).where(eq(memorials.id, id));
    } catch (error) {
      return { error: error instanceof Error ? error.message : "تم حفظ البيانات لكن تعذر رفع الصورة." };
    }
  }
  const cover = formData.get("cover");
  if (cover instanceof File && cover.size) {
    try {
      const image = await storeImage(cover, id, user.id);
      if (image) await db.update(memorials).set({ coverUrl: `/api/media/${image.id}` }).where(eq(memorials.id, id));
    } catch (error) {
      return { error: error instanceof Error ? error.message : "تم حفظ البيانات لكن تعذر رفع الغلاف." };
    }
  }
  await db.insert(auditLogs).values({ actorId: user.id, action: "memorial.update", entityType: "memorial", entityId: id });
  revalidatePath(`/m/${slug}`);
  revalidatePath(`/dashboard/memorials/${id}`);
  return { success: "تم حفظ التعديلات." };
}

export async function publishMemorialAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const id = cleanText(formData.get("id"), 50);
  if (!(await canManageMemorial(user.id, id))) throw new Error("FORBIDDEN");
  const publish = cleanText(formData.get("mode"), 20) === "publish";
  await db.update(memorials).set({ status: publish ? "published" : "draft", publishedAt: publish ? new Date() : null, updatedAt: new Date() }).where(eq(memorials.id, id));
  await db.insert(auditLogs).values({ actorId: user.id, action: publish ? "memorial.publish" : "memorial.unpublish", entityType: "memorial", entityId: id });
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/memorials/${id}`);
}

export async function addTimelineAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const memorialId = cleanText(formData.get("memorialId"), 50);
  if (!(await canManageMemorial(user.id, memorialId))) throw new Error("FORBIDDEN");
  const title = cleanText(formData.get("title"), 180);
  if (title.length < 2) return;
  await db.insert(timelineEvents).values({
    memorialId,
    title,
    description: cleanText(formData.get("description"), 1800),
    eventDate: cleanText(formData.get("eventDate"), 10) || null,
    yearLabel: cleanText(formData.get("yearLabel"), 30),
    sortOrder: Number(cleanText(formData.get("sortOrder"), 5)) || 0,
  });
  revalidatePath(`/dashboard/memorials/${memorialId}`);
}

export async function deleteTimelineAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const id = cleanText(formData.get("id"), 50);
  const [event] = await db.select().from(timelineEvents).where(eq(timelineEvents.id, id)).limit(1);
  if (!event || !(await canManageMemorial(user.id, event.memorialId))) throw new Error("FORBIDDEN");
  await db.delete(timelineEvents).where(eq(timelineEvents.id, id));
  revalidatePath(`/dashboard/memorials/${event.memorialId}`);
}

export async function addCharityAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const memorialId = cleanText(formData.get("memorialId"), 50);
  if (!(await canManageMemorial(user.id, memorialId))) throw new Error("FORBIDDEN");
  const title = cleanText(formData.get("title"), 180);
  const organization = cleanText(formData.get("organization"), 180);
  if (title.length < 2 || organization.length < 2) return;
  const url = cleanText(formData.get("externalUrl"), 500);
  if (url && !/^https:\/\//.test(url)) return;
  await db.insert(charities).values({ memorialId, title, organization, description: cleanText(formData.get("description"), 1800), externalUrl: url || null, verified: false });
  revalidatePath(`/dashboard/memorials/${memorialId}`);
}

export async function addGalleryAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const memorialId = cleanText(formData.get("memorialId"), 50);
  if (!(await canManageMemorial(user.id, memorialId))) throw new Error("FORBIDDEN");
  const files = formData.getAll("images").filter((file): file is File => file instanceof File && file.size > 0).slice(0, 8);
  for (const file of files) await storeImage(file, memorialId, user.id);
  revalidatePath(`/dashboard/memorials/${memorialId}`);
}

export async function addAudioAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const memorialId = cleanText(formData.get("memorialId"), 50);
  if (!(await canManageMemorial(user.id, memorialId))) throw new Error("FORBIDDEN");
  const file = formData.get("audio");
  if (file instanceof File && file.size) await storeAudio(file, memorialId, user.id);
  revalidatePath(`/dashboard/memorials/${memorialId}`);
}

export async function deleteMediaAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const id = cleanText(formData.get("id"), 50);
  const [item] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!item || !(await canManageMemorial(user.id, item.memorialId))) throw new Error("FORBIDDEN");
  await db.delete(media).where(eq(media.id, id));
  await removeMediaFile(item.storageKey);
  await db.update(memorials).set({ portraitUrl: null }).where(and(eq(memorials.id, item.memorialId), eq(memorials.portraitUrl, `/api/media/${id}`)));
  revalidatePath(`/dashboard/memorials/${item.memorialId}`);
}

export async function moderatePostAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const id = cleanText(formData.get("id"), 50);
  const status = cleanText(formData.get("status"), 20);
  if (!["approved", "rejected", "pending"].includes(status)) throw new Error("INVALID_STATUS");
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post || !(await canManageMemorial(user.id, post.memorialId))) throw new Error("FORBIDDEN");
  await db.update(posts).set({ status: status as "approved" | "rejected" | "pending", moderatedAt: new Date(), moderatedBy: user.id }).where(eq(posts.id, id));
  if (post.audioMediaId) {
    await db.update(media).set({ status: status === "approved" ? "approved" : status === "rejected" ? "rejected" : "pending" }).where(eq(media.id, post.audioMediaId));
  }
  revalidatePath(`/dashboard/memorials/${post.memorialId}`);
}

export async function backupAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const memorialId = cleanText(formData.get("memorialId"), 50);
  const backup = await createMemorialBackup(user.id, memorialId);
  redirect(`/api/backups/${backup.id}`);
}