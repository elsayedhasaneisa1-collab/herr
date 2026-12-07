import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { backups } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const [backup] = await db.select().from(backups).where(and(eq(backups.id, id), eq(backups.userId, user.id))).limit(1);
  if (!backup) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return new NextResponse(JSON.stringify(backup.snapshot, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="seeratna-backup-${id}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}