import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { ArrowLeft, Check } from "lucide-react";
import { db } from "@/db";
import { plans } from "@/db/schema";
import { ensurePlans } from "@/lib/plans";
import { PageShell } from "@/components/site-header";
import { formatMoney } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "الباقات والأسعار" };

export default async function PricingPage() {
  await ensurePlans();
  const items = await db.select().from(plans).orderBy(asc(plans.sortOrder));
  const user = await getCurrentUser();
  return <PageShell>
    <section className="section-sm"><div className="container"><Reveal><div className="pricing-intro"><span className="eyebrow">الباقات · وضوح دون مفاجآت</span><h1>ابدأ مجانًا.<br />وسّع الأرشيف حين تحتاج.</h1><p>الصفحة الأساسية والدعاء والمشاركة وQR تبقى متاحة دون اشتراك. الباقات المدفوعة للمساحة والتخصيص والإدارة العائلية المتقدمة.</p></div></Reveal>
      <Stagger className="pricing-grid">{items.map((plan) => <StaggerItem key={plan.id}><article className={`price-column ${plan.code === "legacy" ? "featured" : ""}`}>
        <div className="price-head"><h2>{plan.name}</h2>{plan.code === "legacy" && <span className="price-ribbon">للسيرة المتكاملة</span>}</div>
        <p className="price-description">{plan.description}</p>
        <div className="price">{plan.monthlyPrice === 0 ? <><strong>مجانًا</strong><small>دون بطاقة دفع</small></> : <><strong>{formatMoney(plan.yearlyPrice)}</strong> <span>/ سنويًا</span><small>أو {formatMoney(plan.monthlyPrice)} شهريًا · أو {formatMoney(plan.lifetimePrice)} لمرة واحدة</small></>}</div>
        <ul className="feature-list">{plan.features.map((feature) => <li key={feature}><Check size={13} style={{ color: "var(--earth)", flexShrink: 0, marginTop: 6 }} />{feature}</li>)}</ul>
        <Link className={`btn ${plan.code === "legacy" ? "btn-primary" : "btn-quiet"} btn-block`} href={user ? `/dashboard/billing?plan=${plan.code}` : `/auth/register?next=${encodeURIComponent(`/dashboard/billing?plan=${plan.code}`)}`}> {plan.code === "free" ? "ابدأ مجانًا" : "اختيار الباقة"}<ArrowLeft size={14} /></Link>
      </article></StaggerItem>)}</Stagger>
      <p className="pricing-note">الأسعار مقترحة للسوق المصري وتخضع لمراجعة التكاليف والضرائب قبل الإطلاق. لن نحذف صفحة أساسية بسبب انتهاء اشتراك مدفوع؛ ستتوقف مزايا الباقة فقط.</p>
    </div></section>
    <section className="cta-band"><div className="container cta-inner"><div><h2>الدعاء لا يُحاسب عليه.</h2><p>ابدأ بالأساسيات مجانًا، ثم قرر بهدوء ما إذا كان الأسرة تحتاج مساحة أكبر.</p></div><Link className="btn btn-primary btn-lg" href={user ? "/dashboard" : "/auth/register"}>ابدأ أرشيفك</Link></div></section>
  </PageShell>;
}
