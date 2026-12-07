import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { memorials } from "@/db/schema";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await db.select({ slug: memorials.slug, updatedAt: memorials.updatedAt }).from(memorials).where(and(eq(memorials.status, "published"), eq(memorials.visibility, "public"), eq(memorials.noIndex, false))).limit(5000);
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/archive"), changeFrequency: "monthly", priority: .8 },
    { url: absoluteUrl("/pricing"), changeFrequency: "monthly", priority: .8 },
    { url: absoluteUrl("/help"), changeFrequency: "monthly", priority: .6 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: .3 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: .3 },
    ...rows.map((row) => ({ url: absoluteUrl(`/m/${row.slug}`), lastModified: row.updatedAt, changeFrequency: "weekly" as const, priority: .7 })),
  ];
}