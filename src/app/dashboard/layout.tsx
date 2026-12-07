import Link from "next/link";
import { redirect } from "next/navigation";
import { Archive, Bell, CreditCard, FolderOpen, HelpCircle, LayoutDashboard, Settings, Users } from "lucide-react";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/auth/actions";

export const dynamic = "force-dynamic";
const links = [
  ["/dashboard", "نظرة عامة", LayoutDashboard],
  ["/dashboard/memorials/new", "صفحة جديدة", FolderOpen],
  ["/dashboard/family", "العائلة", Users],
  ["/dashboard/billing", "الباقة والمدفوعات", CreditCard],
  ["/dashboard/settings", "الإعدادات", Settings],
  ["/help", "المساعدة", HelpCircle],
];

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  return <><SiteHeader minimal /><div className="dashboard-shell"><div className="container dashboard-layout">
    <aside className="dashboard-sidebar">
      <span className="eyebrow">أرشيفي</span>
      <nav aria-label="أقسام الحساب">{links.map(([href, label, Icon]) => { const IconComponent = Icon as typeof Archive; return <Link key={href as string} href={href as string}><IconComponent strokeWidth={1.4} />{label as string}</Link>; })}</nav>
      <div className="dashboard-user"><strong>{user.name}</strong><span>{user.email}</span><form action={logoutAction}><button className="btn btn-text btn-sm" style={{ paddingInline: 0, marginTop: 10 }} type="submit">تسجيل الخروج</button></form></div>
    </aside>
    <div className="dashboard-content"><nav className="dashboard-nav dashboard-mobile-nav" aria-label="أقسام الحساب">{links.slice(0, 5).map(([href, label]) => <Link key={href as string} href={href as string}>{label as string}</Link>)}</nav>{children}</div>
  </div></div></>;
}

export function DashboardGreeting({ name }: { name: string }) {
  const hour = new Date().getHours();
  return <>{hour < 12 ? "صباح الخير" : "مساء الخير"}، {name.split(" ")[0]}</>;
}
