import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/db";
import { memorials } from "@/db/schema";
import { canManageMemorial } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { absoluteUrl, yearOf } from "@/lib/utils";
import { PrintButton } from "@/components/copy-button";

export const dynamic = "force-dynamic";

export default async function MemorialCardPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const { id } = await params;
  if (!(await canManageMemorial(user.id, id))) notFound();
  const [memorial] = await db.select().from(memorials).where(eq(memorials.id, id)).limit(1);
  if (!memorial) notFound();
  const qr = await QRCode.toDataURL(absoluteUrl(`/q/${id}`), { width: 1000, margin: 2, errorCorrectionLevel: "H" });
  return <div className="narrow" style={{ padding: "36px 0" }}>
    <div className="no-print row-actions" style={{ marginBottom: 20 }}><PrintButton label="طباعة البطاقة / حفظ PDF" /></div>
    <article className="panel" style={{ maxWidth: 520, margin: "auto", textAlign: "center", padding: 40, border: "1px solid var(--line)" }}>
      <span className="eyebrow">سيرتنا</span>
      {memorial.portraitUrl && <img src={memorial.portraitUrl} alt="" style={{ width: 130, height: 155, borderRadius: "65px 65px 20px 20px", objectFit: "cover", margin: "18px auto" }} />}
      <h1 className="memorial-name" style={{ fontSize: "2.6rem" }}>{memorial.fullName}</h1>
      <p className="muted">{[yearOf(memorial.birthDate), yearOf(memorial.deathDate)].filter(Boolean).join(" — ")}</p>
      {memorial.epitaph && <p className="serif" style={{ fontSize: "1.2rem" }}>{memorial.epitaph}</p>}
      <img src={qr} alt="QR" style={{ width: 230, height: 230, margin: "24px auto" }} />
      <p className="muted small">امسح الرمز لقراءة السيرة ومشاركة ذكرى أو دعاء</p>
      <p dir="ltr" className="small muted">{absoluteUrl(`/m/${memorial.slug}`)}</p>
    </article>
  </div>;
}