import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
const tabs = [["/admin", "نظرة عامة"], ["/admin/users", "المستخدمون"], ["/admin/memorials", "الصفحات"], ["/admin/reports", "البلاغات"], ["/admin/payments", "الاشتراكات والدفع"], ["/admin/content", "التصميم والإعدادات"], ["/admin/support", "الدعم"], ["/admin/audit", "سجل العمليات"]];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/admin");
  if (user.role !== "admin") redirect("/dashboard");
  return <><SiteHeader minimal /><div className="admin-shell"><div className="admin-head"><div className="container"><span className="eyebrow" style={{ color: "var(--gold)" }}>غرفة الإدارة · صلاحيات مستقلة</span><h1>إدارة سيرتنا</h1><p>تُتحقق صلاحيات الإدارة على الخادم في كل عملية، ولا تكفي الواجهة لإخفاء الإجراءات.</p></div></div><div className="admin-body"><div className="container"><div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 18 }}><nav className="admin-tabs" aria-label="أقسام الإدارة">{tabs.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav><ShieldCheck size={19} style={{ color: "var(--earth)", flexShrink: 0 }} /></div>{children}</div></div></div></>;
}
