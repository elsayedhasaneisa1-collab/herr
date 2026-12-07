import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { backups, charities, media, memorials, posts, timelineEvents } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const owned = await db.select().from(memorials).where(eq(memorials.ownerId, user.id));
  const ids = owned.map((item) => item.id);
  const [gallery, timeline, contributions, charityItems, backupItems] = ids.length ? await Promise.all([
    db.select().from(media).where(inArray(media.memorialId, ids)),
    db.select().from(timelineEvents).where(inArray(timelineEvents.memorialId, ids)),
    db.select().from(posts).where(inArray(posts.memorialId, ids)),
    db.select().from(charities).where(inArray(charities.memorialId, ids)),
    db.select().from(backups).where(inArray(backups.memorialId, ids)),
  ]) : [[], [], [], [], []];
  const data = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, name: user.name, email: user.email, phone: user.phone, createdAt: user.createdAt },
    memorials: owned,
    media: gallery,
    timeline,
    contributions,
    charities: charityItems,
    backups: backupItems,
  };
  return new NextResponse(JSON.stringify(data, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="seeratna-data-${user.id}.json"`, "Cache-Control": "private, no-store" } });
}