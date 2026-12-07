"use server";

import { eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { media, memorials, users } from "@/db/schema";
import { destroySession, getCurrentUser, verifyPassword } from "@/lib/auth";
import { cleanText } from "@/lib/security";
import { removeMediaFile } from "@/lib/storage";
import type { ActionState } from "@/app/auth/actions";

export async function deleteAccountAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة." };
  const password = String(formData.get("password") ?? "");
  const confirmation = cleanText(formData.get("confirmation"), 160);
  if (confirmation !== user.email) return { error: "اكتب بريدك كما هو لتأكيد حذف الحساب." };
  if (!verifyPassword(password, user.passwordHash)) return { error: "كلمة المرور غير صحيحة." };
  const owned = await db.select({ id: memorials.id }).from(memorials).where(eq(memorials.ownerId, user.id));
  const ids = owned.map((item) => item.id);
  if (ids.length) {
    const files = await db.select({ key: media.storageKey }).from(media).where(inArray(media.memorialId, ids));
    await Promise.all(files.map((file) => removeMediaFile(file.key)));
  }
  await db.delete(users).where(eq(users.id, user.id));
  await destroySession();
  redirect("/?deleted=1");
}

export async function supportAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const name = cleanText(formData.get("name"), 80);
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const subject = cleanText(formData.get("subject"), 160);
  const message = cleanText(formData.get("message"), 3000);
  if (name.length < 2 || subject.length < 3 || message.length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "أكمل الاسم والبريد والموضوع والرسالة." };
  const { db: database } = await import("@/db");
  const { supportMessages } = await import("@/db/schema");
  await database.insert(supportMessages).values({ userId: user?.id, name, email, subject, message });
  return { success: "وصلت رسالتك إلى فريق الدعم. نراجع الرسائل بحسب الأولوية الإنسانية." };
}