import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type NotificationRow = { id: string; author_name: string; kind: string; created_at: string; memorial_id: string; full_name: string };

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const result = await db.execute<NotificationRow>(sql`
    SELECT p.id, p.author_name, p.kind, p.created_at, m.id AS memorial_id, m.full_name
    FROM posts p JOIN memorials m ON m.id = p.memorial_id
    WHERE p.status = 'pending' AND (
      m.owner_id = ${user.id} OR EXISTS (
        SELECT 1 FROM family_members fm
        WHERE fm.user_id = ${user.id} AND fm.status = 'active' AND fm.role IN ('owner','editor')
          AND (fm.family_id = m.family_id OR fm.family_id IN (SELECT family_id FROM family_memorials WHERE memorial_id = m.id))
      )
    ) ORDER BY p.created_at DESC LIMIT 12
  `);
  return NextResponse.json({
    items: result.rows.map((row) => ({
      id: row.id,
      title: row.kind === "prayer" ? "دعاء جديد" : row.kind === "memory" ? "ذكرى جديدة" : "رسالة تعزية",
      body: `${row.author_name} · ${row.full_name}`,
      url: `/dashboard/memorials/${row.memorial_id}?tab=moderation`,
      createdAt: row.created_at,
    })),
  });
}
