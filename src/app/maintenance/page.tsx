import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { PageShell } from "@/components/site-header";

export const metadata: Metadata = { title: "الصيانة", robots: { index: false, follow: false } };

export default function MaintenancePage() {
  return <PageShell footer={false}><section className="error-page"><div className="container error-grid"><div className="error-image"><img src="/images/maintenance.png" alt="أدوات ترميم أرشيف مرتبة بعناية" /></div><div className="error-copy"><span className="error-code">صيانة قصيرة · نحافظ على الأرشيف</span><h1>نرتب الرفوف<br />لنعود إليك بهدوء.</h1><p>سيرتنا في صيانة مخطط لها. صفحات الأرشيف المحفوظة ومحتوى الأسرة لا يُحذف أثناء الصيانة. حاول مرة أخرى بعد قليل.</p><div className="hero-actions"><Link className="btn btn-primary" href="/"><RotateCcw size={15} />العودة للرئيسية</Link><Link className="btn btn-quiet" href="/help">مركز المساعدة<ArrowLeft size={15} /></Link></div></div></div></section></PageShell>;
}
