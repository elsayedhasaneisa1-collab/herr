import type { Metadata } from "next";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

export const metadata: Metadata = { title: "دون اتصال", robots: { index: false, follow: false } };

export default function OfflinePage() {
  return <main className="offline-page"><section className="error-page"><div className="container error-grid"><div className="error-image"><img src="/images/offline.png" alt="كتاب أرشيف مغلق ومصباح قراءة هادئ" /></div><div className="error-copy"><span className="error-code">دون اتصال · الأرشيف معك</span><h1>الإنترنت غائب،<br />والحكاية باقية.</h1><p>يمكنك قراءة الصفحات التي حفظها المتصفح على هذا الجهاز. للإضافة أو المراجعة أو النشر، أعد الاتصال ثم حدّث الصفحة.</p><div className="hero-actions"><Link className="btn btn-primary" href="/"><RefreshCw size={15} />حاول الاتصال</Link></div></div></div></section></main>;
}
