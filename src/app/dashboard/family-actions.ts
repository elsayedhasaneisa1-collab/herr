"use server";

import { randomBytes } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { auditLogs, families, familyMembers, familyMemorials, memorials, users } from "@/db/schema";
import { canManageMemorial } from "@/lib/access";
import { getCurrentUser, hashToken } from "@/lib/auth";
import { sendFamilyInviteEmail } from "@/lib/email";
import { getFamilyAccess } from "@/lib/family";
import { cleanText, slugify } from "@/lib/security";
import type { ActionState } from "@/app/auth/actions";

export async function createFamilyAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة." };
  const name = cleanText(formData.get("name"), 120);
  const description = cleanText(formData.get("description"), 1200);
  if (name.length < 2) return { error: "اكتب اسم العائلة." };
  let slug = slugify(cleanText(formData.get("slug"), 80) || name);
  const [existing] = await db.select({ id: families.id }).from(families).where(eq(families.slug, slug)).limit(1);
  if (existing) slug = `${slug}-${randomBytes(2).toString("hex")}`;
  const [family] = await db.insert(families).values({ ownerId: user.id, name, slug, description, visibility: "unlisted" }).returning();
  await db.insert(familyMembers).values({ familyId: family.id, userId: user.id, email: user.email, role: "owner", status: "active", invitedBy: user.id });
  await db.insert(auditLogs).values({ actorId: user.id, action: "family.create", entityType: "family", entityId: family.id });
  revalidatePath("/dashboard/family");
  redirect("/dashboard/family?created=1");
}

export async function attachMemorialAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const familyId = cleanText(formData.get("familyId"), 50);
  const memorialId = cleanText(formData.get("memorialId"), 50);
  const familyAccess = await getFamilyAccess(user.id, familyId);
  if (!familyAccess || familyAccess.role === "viewer") throw new Error("FORBIDDEN");
  if (!(await canManageMemorial(user.id, memorialId))) throw new Error("FORBIDDEN");
  await db.transaction(async (tx) => {
    await tx.update(memorials).set({ familyId, updatedAt: new Date() }).where(eq(memorials.id, memorialId));
    await tx.insert(familyMemorials).values({ familyId, memorialId }).onConflictDoNothing();
  });
  revalidatePath("/dashboard/family");
}

export async function inviteMemberAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة." };
  const familyId = cleanText(formData.get("familyId"), 50);
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const role = cleanText(formData.get("role"), 20) === "editor" ? "editor" : "viewer";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "صيغة البريد غير صحيحة." };
  const access = await getFamilyAccess(user.id, familyId);
  if (!access || access.role === "viewer") return { error: "ليست لديك صلاحية دعوة أفراد إلى هذه العائلة." };
  const token = randomBytes(28).toString("base64url");
  const [existingUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  await db
    .insert(familyMembers)
    .values({ familyId, email, userId: existingUser?.id, role, status: "invited", inviteTokenHash: hashToken(token), invitedBy: user.id })
    .onConflictDoUpdate({
      target: [familyMembers.familyId, familyMembers.email],
      set: { role, status: "invited", inviteTokenHash: hashToken(token), userId: existingUser?.id, invitedBy: user.id, updatedAt: new Date() },
    });
  await sendFamilyInviteEmail(email, access.family.name, token);
  revalidatePath("/dashboard/family");
  const devLink = process.env.RESEND_API_KEY ? "" : ` رابط الدعوة في بيئة التطوير: /family/invite?token=${token}`;
  return { success: `تم تسجيل الدعوة إلى ${email}.${devLink}` };
}

export async function updateFamilyMemberAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const id = cleanText(formData.get("id"), 50);
  const role = cleanText(formData.get("role"), 20);
  const remove = cleanText(formData.get("mode"), 20) === "remove";
  const [member] = await db.select().from(familyMembers).where(eq(familyMembers.id, id)).limit(1);
  if (!member) return;
  const access = await getFamilyAccess(user.id, member.familyId);
  if (!access || access.role !== "owner") throw new Error("FORBIDDEN");
  if (member.role === "owner") return;
  if (remove) await db.update(familyMembers).set({ status: "revoked", updatedAt: new Date() }).where(eq(familyMembers.id, id));
  else if (["editor", "viewer"].includes(role)) await db.update(familyMembers).set({ role: role as "editor" | "viewer", updatedAt: new Date() }).where(eq(familyMembers.id, id));
  revalidatePath("/dashboard/family");
}

export async function transferOwnershipAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "انتهت الجلسة." };
  const memorialId = cleanText(formData.get("memorialId"), 50);
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const [memorial] = await db.select().from(memorials).where(eq(memorials.id, memorialId)).limit(1);
  if (!memorial || memorial.ownerId !== user.id) return { error: "مالك الصفحة فقط يستطيع نقل الملكية." };
  const [recipient] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!recipient) return { error: "لا يوجد حساب بهذا البريد. اطلب من الفرد إنشاء حساب أولًا." };
  if (recipient.id === user.id) return { error: "أنت المالك الحالي بالفعل." };
  await db.update(memorials).set({ ownerId: recipient.id, updatedAt: new Date() }).where(eq(memorials.id, memorialId));
  await db.insert(auditLogs).values({ actorId: user.id, action: "memorial.transfer", entityType: "memorial", entityId: memorialId, metadata: { to: recipient.id } });
  revalidatePath("/dashboard");
  return { success: `تم نقل ملكية الصفحة إلى ${recipient.name}.` };
}

export async function acceptInvitationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const token = cleanText(formData.get("token"), 300);
  const [invite] = await db.select().from(familyMembers).where(and(eq(familyMembers.inviteTokenHash, hashToken(token)), eq(familyMembers.status, "invited"))).limit(1);
  if (!invite || invite.email !== user.email.toLowerCase()) throw new Error("INVALID_INVITE");
  await db.update(familyMembers).set({ userId: user.id, email: user.email, status: "active", inviteTokenHash: null, updatedAt: new Date() }).where(eq(familyMembers.id, invite.id));
  redirect(`/family/${(await db.select({ slug: families.slug }).from(families).where(eq(families.id, invite.familyId)).limit(1))[0].slug}`);
}