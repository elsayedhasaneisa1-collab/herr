import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/auth/actions";
import { Logo, ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "@/components/mobile-nav";
import { InstallButton } from "@/components/install-button";
import { NotificationBell } from "@/components/notification-bell";

export async function SiteHeader({ minimal = false }: { minimal?: boolean }) {
  const user = await getCurrentUser();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        {!minimal && <nav className="desktop-nav" aria-label="التنقل الرئيسي"><Link href="/archive">فكرة الأرشيف</Link><Link href="/pricing">الباقات</Link><Link href="/help">المساعدة</Link><Link href="/privacy">الخصوصية</Link></nav>}
        <div className="header-actions">
          <InstallButton className="btn btn-ghost desktop-only" />
          <ThemeToggle />
          {user && <NotificationBell />}
          {user ? <>
            <Link className="btn btn-quiet desktop-only" href={user.role === "admin" ? "/admin" : "/dashboard"}>{user.role === "admin" ? "الإدارة" : "أرشيفي"}</Link>
            <form action={logoutAction} className="desktop-only"><button className="btn btn-text" type="submit">خروج</button></form>
          </> : !minimal && <><Link className="btn btn-text desktop-only" href="/auth/login">دخول</Link><Link className="btn btn-primary desktop-only" href="/auth/register">ابدأ أرشيفك<ArrowUpLeft size={16} /></Link></>}
          {!minimal && <MobileNav authenticated={Boolean(user)} />}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-manifesto"><span className="eyebrow">سيرتنا · أرشيف إنساني</span><h2>الذاكرة لا تُحفظ في صورة واحدة،<br />بل في الحكايات التي نتشاركها.</h2></div>
        <div className="footer-cta"><p>ابدأ بالأساسيات، وأكمل الأرشيف على مهل مع أسرتك.</p><Link className="btn btn-light" href="/auth/register">أنشئ صفحة تذكارية<ArrowUpLeft size={17} /></Link></div>
      </div>
      <div className="container footer-links">
        <div className="footer-brand"><Logo light /><p>مساحة عربية مستقلة لحفظ سيرة المتوفين وذكرياتهم، دون إعلانات أو بيع للبيانات.</p></div>
        <div><strong>اكتشف</strong><Link href="/archive">فكرة الأرشيف</Link><Link href="/pricing">الباقات</Link><Link href="/help">المساعدة</Link></div>
        <div><strong>الثقة</strong><Link href="/privacy">الخصوصية</Link><Link href="/terms">الشروط</Link><Link href="/help#report">الإبلاغ والإزالة</Link></div>
        <div><strong>ابدأ</strong><Link href="/auth/register">إنشاء حساب</Link><Link href="/auth/login">تسجيل الدخول</Link><Link href="/dashboard">إدارة الأرشيف</Link></div>
      </div>
      <div className="container footer-bottom"><span>© {new Date().getFullYear()} سيرتنا. جميع الحقوق محفوظة.</span><span>صُممت بهدوء، للعائلات لا لجمع البيانات.</span></div>
    </footer>
  );
}

export function PageShell({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return <><SiteHeader /><main id="main-content">{children}</main>{footer && <SiteFooter />}</>;
}

export { EmptyState } from "@/components/ui";
