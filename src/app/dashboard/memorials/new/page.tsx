import type { Metadata } from "next";
import { MemorialWizard } from "./wizard";

export const metadata: Metadata = { title: "إنشاء صفحة تذكارية" };

export default function NewMemorialPage() {
  return <><div className="dashboard-head"><div><span className="eyebrow">بداية أرشيف جديد</span><h1>صفحة جديدة لمن تحب</h1><p>لن تستغرق البداية أكثر من دقائق. تُحفظ المسودة النصية على جهازك تلقائيًا.</p></div></div><MemorialWizard /></>;
}
