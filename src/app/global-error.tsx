"use client";

import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import "./globals.css";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="ar" dir="rtl"><body><section className="error-page"><div className="container error-grid"><div className="error-image"><img src="/images/maintenance.png" alt="" /></div><div className="error-copy"><span className="error-code">خطأ غير متوقع</span><h1>تعثّر الأرشيف للحظة.</h1><p>لم نتمكن من إكمال طلبك. لم يتم تأكيد أي عملية دفع أو نشر. يمكنك المحاولة مرة أخرى أو العودة للرئيسية.</p><div className="hero-actions"><button className="btn btn-primary" onClick={reset}><RotateCcw size={15} />حاول مرة أخرى</button><Link className="btn btn-quiet" href="/">العودة للرئيسية<ArrowLeft size={15} /></Link></div></div></div></section></body></html>;
}
