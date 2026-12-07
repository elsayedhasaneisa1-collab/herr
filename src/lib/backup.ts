import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { backups, media, memorials, posts, timelineEvents } from "@/db/schema";
import { canManageMemorial } from "@/lib/access";

export async function createMemorialBackup(userId: string, memorialId: string) {
  if (!(await canManageMemorial(userId, memorialId))) throw new Error("FORBIDDEN");
  const [memorial] = await db.select().from(memorials).where(eq(memorials.id, memorialId)).limit(1);
  if (!memorial) throw new Error("NOT_FOUND");
  const [gallery, timeline, contributions] = await Promise.all([
    db.select().from(media).where(eq(media.memorialId, memorialId)),
    db.select().from(timelineEvents).where(eq(timelineEvents.memorialId, memorialId)),
    db.select().from(posts).where(and(eq(posts.memorialId, memorialId), eq(posts.status, "approved"))),
  ]);
  const [backup] = await db
    .insert(backups)
    .values({ userId, memorialId, snapshot: { memorial, gallery, timeline, contributions, exportedAt: new Date().toISOString() } })
    .returning();
  return backup;
}

export async function latestBackup(userId: string, memorialId: string) {
  if (!(await canManageMemorial(userId, memorialId))) return null;
  const [backup] = await db
    .select()
    .from(backups)
    .where(and(eq(backups.memorialId, memorialId), gt(backups.createdAt, new Date(0))))
    .orderBy(backups.createdAt)
    .limit(1);
  return backup ?? null;
}