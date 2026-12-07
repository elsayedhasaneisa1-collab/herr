import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { PageShell } from "@/components/site-header";

export default function NotFound() {
  return <PageShell><section className="error-page"><div className="container error-grid">
    <div className="error-image"><img src="/images/not-found.png" alt="إطار أرشيفي فارغ يعبّر عن صفحة غير موجودة" /></div>
    <div className="error-copy"><span className="error-code">404 · الصفحة غير موجودة</span><h1>ربما ضلّت<br />الطريق إلى الأرشيف.</h1><p>الرابط الذي فتحته غير متاح، أو تغيّر مكانه. يمكنك العودة إلى الصفحة الرئيسية أو البحث عن صفحة تذكارية عامة.</p><div className="hero-actions"><Link className="btn btn-primary" href="/">العودة إلى سيرتنا<ArrowLeft size={15} /></Link><Link className="btn btn-quiet" href="/archive"><Search size={15} />اكتشف الأرشيف</Link></div></div>
  </div></section></PageShell>;
}
