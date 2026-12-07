import type { ReactNode } from "react";
import { PageShell } from "@/components/site-header";

export function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <PageShell footer={false}><section className="auth-page">
    <aside className="auth-visual"><img src="/images/hero-archive.jpg" alt="" /><div className="auth-visual-content"><span>سيرتنا · أرشيف إنساني</span><blockquote>«الحكايات الجميلة تستحق أن تجد طريقها إلى من بعدنا.»</blockquote><small>مساحة الأسرة · محترمة وخاصة</small></div></aside>
    <div className="auth-form-side"><div className="auth-card"><span className="eyebrow">أرشيف سيرتنا</span><h1>{title}</h1><p>{intro}</p>{children}</div></div>
  </section></PageShell>;
}
