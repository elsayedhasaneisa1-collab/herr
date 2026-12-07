import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { media, memorials } from "@/db/schema";
import { canManageMemorial, canViewMemorial } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { readMediaFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db
    .select({ media, memorial: memorials })
    .from(media)
    .innerJoin(memorials, eq(memorials.id, media.memorialId))
    .where(eq(media.id, id))
    .limit(1);
  if (!row) return new NextResponse("Not found", { status: 404 });
  const user = await getCurrentUser();
  const manager = user ? await canManageMemorial(user.id, row.memorial.id) : false;
  if (row.media.status !== "approved" && !manager) return new NextResponse("Not found", { status: 404 });
  if (!(await canViewMemorial(row.memorial, user?.id)) && !manager) return new NextResponse("Not found", { status: 404 });
  try {
    const file = await readMediaFile(row.media.storageKey);
    const isPublic = row.memorial.status === "published" && row.memorial.visibility !== "private" && row.media.status === "approved";
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": row.media.mimeType,
        "Content-Length": String(file.length),
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": isPublic ? "public, max-age=3600, stale-while-revalidate=86400" : "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}