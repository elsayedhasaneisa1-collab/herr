import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, inArray } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { families, familyMemorials, memorials } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getFamilyAccess } from "@/lib/family";
import { yearOf } from "@/lib/utils";
import { PageShell } from "@/components/site-header";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "صفحة العائلة", robots: { index: false, follow: false } };

export default async function FamilyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [family] = await db.select().from(families).where(eq(families.slug, slug)).limit(1);
  if (!family) notFound();
  const user = await getCurrentUser();
  const access = await getFamilyAccess(user?.id ?? null, family.id);
  if (family.visibility === "private" && !access) notFound();
  const links = await db.select({ memorialId: familyMemorials.memorialId }).from(familyMemorials).where(eq(familyMemorials.familyId, family.id));
  const ids = links.map((item) => item.memorialId);
  const items = ids.length ? await db.select().from(memorials).where(and(inArray(memorials.id, ids), eq(memorials.status, "published"), family.visibility === "public" ? eq(memorials.visibility, "public") : undefined)) : [];
  return <PageShell><section className="family-hero"><div className="container"><Reveal><span className="eyebrow">أرشيف عائلي · {items.length} صفحة محفوظة</span><h1>{family.name}</h1>{family.description && <p>{family.description}</p>}</Reveal></div></section>
    <section className="section-sm"><div className="container"><Stagger className="family-grid">{items.map((item, index) => <StaggerItem key={item.id}><Link href={`/m/${item.slug}`} className="family-card"><div className="memorial-thumb">{item.portraitUrl ? <img src={item.portraitUrl} alt="" /> : item.fullName.charAt(0)}</div><div><span className="eyebrow" style={{ marginBottom: 5 }}>0{index + 1}</span><h3>{item.fullName}</h3><p>{[yearOf(item.birthDate), yearOf(item.deathDate)].filter(Boolean).join(" — ")}</p>{item.epitaph && <p>{item.epitaph}</p>}</div><ArrowLeft size={18} /></Link></StaggerItem>)}</Stagger>{items.length === 0 && <p className="muted">لا توجد صفحات منشورة في هذا الأرشيف بعد.</p>}</div></section>
  </PageShell>;
}
