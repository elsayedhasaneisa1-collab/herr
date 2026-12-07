"use server";

import { randomBytes } from "crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { passwordResetTokens, sessions, users } from "@/db/schema";
import { createSession, destroySession, getCurrentUser, hashPassword, hashToken, verifyPassword } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";
import { cleanText, getRequestIp, hashIp, rateLimit } from "@/lib/security";

export type ActionState = { error?: string; success?: string; redirectTo?: string };

function validPassword(password: string) {
  return password.length >= 10 && /[A-Za-z؀-ۿ]/.test(password) && /\d/.test(password);
}

function safeNext(value: FormDataEntryValue | null, fallback: string) {
  const next = cleanText(value, 500);
  return next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export async function registerAction(_: ActionState, formData: FormData): Promise<ActionState> {
  if (cleanText(formData.get("website"), 100)) return { error: "تعذر إنشاء الحساب." };
  const name = cleanText(formData.get("name"), 80);
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (name.length < 2) return { error: "اكتب اسمك كما تحب أن يظهر في حسابك." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "صيغة البريد الإلكتروني غير صحيحة." };
  if (!validPassword(password)) return { error: "كلمة المرور يجب ألا تقل عن 10 أحرف وتحتوي على حرف ورقم." };
  const ip = await getRequestIp();
  if (!(await rateLimit(`register:${hashIp(ip)}`, 5, 3600))) return { error: "محاولات كثيرة. حاول مرة أخرى بعد ساعة." };
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { error: "يوجد حساب مرتبط بهذا البريد. يمكنك تسجيل الدخول." };
  const user = await db.transaction(async (tx) => {
    const result = await tx.execute<{ count: number }>(`SELECT count(*)::int AS count FROM users`);
    const firstUser = Number(result.rows[0]?.count ?? 0) === 0;
    const [created] = await tx
      .insert(users)
      .values({ name, email, passwordHash: hashPassword(password), role: firstUser ? "admin" : "user" })
      .returning();
    return created;
  });
  await createSession(user.id);
  redirect("/dashboard?welcome=1");
}

export async function loginAction(_: ActionState, formData: FormData): Promise<ActionState> {
  if (cleanText(formData.get("website"), 100)) return { error: "تعذر تسجيل الدخول." };
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ip = await getRequestIp();
  if (!(await rateLimit(`login:${hashIp(ip)}:${email}`, 8, 900))) {
    return { error: "محاولات دخول كثيرة. انتظر 15 دقيقة ثم حاول مجددًا." };
  }
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || !verifyPassword(password, user.passwordHash)) return { error: "البريد أو كلمة المرور غير صحيحة." };
  if (user.status !== "active") return { error: "الحساب موقوف. تواصل مع الدعم لمراجعة الحالة." };
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id);
  redirect(safeNext(formData.get("next"), user.role === "admin" ? "/admin" : "/dashboard"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const ip = await getRequestIp();
  if (!(await rateLimit(`forgot:${hashIp(ip)}`, 4, 3600))) return { error: "محاولات كثيرة. حاول لاحقًا." };
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (user) {
    const token = randomBytes(32).toString("base64url");
    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 3600000),
    });
    await sendPasswordResetEmail(user.email, token);
  }
  return { success: "إذا كان البريد مسجلًا، فستصل تعليمات الاستعادة إليه خلال دقائق." };
}

export async function resetPasswordAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const token = cleanText(formData.get("token"), 300);
  const password = String(formData.get("password") ?? "");
  if (!validPassword(password)) return { error: "كلمة المرور يجب ألا تقل عن 10 أحرف وتحتوي على حرف ورقم." };
  const [record] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashToken(token)),
        gt(passwordResetTokens.expiresAt, new Date()),
        isNull(passwordResetTokens.usedAt),
      ),
    )
    .limit(1);
  if (!record) return { error: "رابط الاستعادة غير صالح أو منتهي الصلاحية." };
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash: hashPassword(password), updatedAt: new Date() }).where(eq(users.id, record.userId));
    await tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, record.id));
    await tx.delete(sessions).where(eq(sessions.userId, record.userId));
  });
  return { success: "تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن." };
}

export async function updateProfileAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة. سجل الدخول مرة أخرى." };
  const name = cleanText(formData.get("name"), 80);
  const phone = cleanText(formData.get("phone"), 30);
  if (name.length < 2) return { error: "الاسم قصير جدًا." };
  await db.update(users).set({ name, phone: phone || null, updatedAt: new Date() }).where(eq(users.id, user.id));
  return { success: "تم حفظ بيانات الحساب." };
}

export async function changePasswordAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة." };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (!verifyPassword(current, user.passwordHash)) return { error: "كلمة المرور الحالية غير صحيحة." };
  if (!validPassword(next)) return { error: "كلمة المرور الجديدة يجب ألا تقل عن 10 أحرف وتحتوي على حرف ورقم." };
  await db.update(users).set({ passwordHash: hashPassword(next), updatedAt: new Date() }).where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await createSession(user.id);
  return { success: "تم تغيير كلمة المرور وتحديث الجلسة." };
}