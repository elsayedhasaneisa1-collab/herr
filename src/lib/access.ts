import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { familyMembers, memorials } from "@/db/schema";

export async function canManageMemorial(userId: string | null, memorialId: string) {
  if (!userId) return false;
  const [row] = await db
    .select({ id: memorials.id })
    .from(memorials)
    .where(
      and(
        eq(memorials.id, memorialId),
        or(
          eq(memorials.ownerId, userId),
          sql`EXISTS (
            SELECT 1 FROM family_members fm
            WHERE fm.user_id = ${userId}
              AND fm.status = 'active'
              AND fm.role IN ('owner', 'editor')
              AND (fm.family_id = ${memorials.familyId} OR fm.family_id IN (
                SELECT family_id FROM family_memorials WHERE memorial_id = ${memorials.id}
              ))
          )`,
        ),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function canViewMemorial(
  memorial: Pick<typeof memorials.$inferSelect, "id" | "ownerId" | "familyId" | "status" | "visibility">,
  userId?: string | null,
) {
  if (memorial.status === "published" && memorial.visibility !== "private") return true;
  if (!userId) return false;
  if (memorial.ownerId === userId) return true;
  const [member] = await db
    .select({ id: familyMembers.id })
    .from(familyMembers)
    .where(
      and(
        eq(familyMembers.userId, userId),
        eq(familyMembers.status, "active"),
        or(
          eq(familyMembers.familyId, memorial.familyId ?? ""),
          sql`${familyMembers.familyId} IN (SELECT family_id FROM family_memorials WHERE memorial_id = ${memorial.id})`,
        ),
      ),
    )
    .limit(1);
  return Boolean(member);
}

export async function getMemorialBySlug(slug: string) {
  const [memorial] = await db.select().from(memorials).where(eq(memorials.slug, slug)).limit(1);
  return memorial ?? null;
}