import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { memorials } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [memorial] = await db.select({ slug: memorials.slug }).from(memorials).where(eq(memorials.id, id)).limit(1);
  if (!memorial) return new Response("الصفحة غير موجودة", { status: 404 });
  redirect(`/m/${memorial.slug}`);
}