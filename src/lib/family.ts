import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { families, familyMembers } from "@/db/schema";

export async function getFamilyAccess(userId: string | null, familyId: string) {
  if (!userId) return null;
  const [row] = await db
    .select({ family: families, member: familyMembers })
    .from(families)
    .leftJoin(familyMembers, and(eq(familyMembers.familyId, families.id), eq(familyMembers.userId, userId), eq(familyMembers.status, "active")))
    .where(and(eq(families.id, familyId), or(eq(families.ownerId, userId), eq(familyMembers.userId, userId))))
    .limit(1);
  if (!row) return null;
  return { family: row.family, role: row.family.ownerId === userId ? "owner" as const : row.member?.role ?? "viewer" };
}

export async function canManageFamily(userId: string | null, familyId: string) {
  const access = await getFamilyAccess(userId, familyId);
  return access?.role === "owner" || access?.role === "editor";
}