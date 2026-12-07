import type { Metadata } from "next";
import { PageShell } from "@/components/site-header";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { supportAction } from "@/app/dashboard/account-actions";
import { getCurrentUser } from "@/lib/auth";
import { Reveal } from "@/components/motion";

export const metadata: Metadata = { title: "المساعدة والدعم" };
const faqs = [
  ["هل الصفحة الأساسية مجانية فعلًا؟", "نعم. إنشاء صفحة أساسية والدعاء والمشاركة وQR لا يحتاج بطاقة دفع. الباقات المدفوعة للمساحة والتخصيص والإدارة العائلية المتقدمة."],
  ["هل تظهر الصفحة في جوجل؟", "ليس افتراضيًا. الوضع الافتراضي هو «كل من لديه الرابط» مع منع الفهرسة. يمكنك جعلها عامة أو خاصة للعائلة فقط."],
  ["من يوافق على الذكريات والرسائل؟", "تصل المساهمات إلى صندوق المراجعة في لوحة إدارة الصفحة. لا تظهر للعائلة قبل موافقة مالك الصفحة أو محرر الأسرة."],
  ["ماذا يحدث إذا تغير الرابط؟", "رمز QR يستخدم مسارًا ثابتًا مستقلًا عن اسم الرابط، لذلك يستمر في العمل بعد تعديل الرابط أو التصميم."],
  ["هل تجمعون تبرعات؟", "لا. قسم الأعمال الخيرية يوثق عملًا تم بالفعل مع جهة حقيقية. لا يوجد زر تبرع ولا محفظة للمنصة داخل الصفحة."],
  ["كيف أطلب إزالة صفحة أو صورة؟", "استخدم رابط «تقديم بلاغ أو طلب إزالة» أسفل أي صفحة، أو راسل الدعم. يمكن إخفاء الصفحة مؤقتًا أثناء مراجعة البلاغ."],
  ["هل يمكنني أخذ نسخة من بياناتي؟", "نعم. من إعدادات الحساب يمكنك تنزيل JSON، ومن كل صفحة يمكنك تنزيل نسخة احتياطية أو طباعتها كملف PDF."],
  ["كيف تعمل الإشعارات؟", "بعد إذنك، يمكنك تفعيل إشعارات الجهاز من مركز الإشعارات. ستصلك تنبيهات بالمساهمات التي تحتاج مراجعة الأسرة."],
];

export default async function HelpPage() {
  const user = await getCurrentUser();
  return <PageShell><section className="help-hero"><div className="container"><Reveal><span className="eyebrow">مركز المساعدة</span><h1>كيف يمكننا أن نسهّل عليك؟</h1><p>إجابات واضحة عن الخصوصية والإدارة والباقات، ورسالة دعم تصل إلى فريق المنصة.</p></Reveal></div></section>
    <section className="section-sm"><div className="container help-grid"><Reveal><div className="help-card faq"><h2>أسئلة متكررة</h2>{faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></Reveal><Reveal delay={.1}><div className="help-card" id="report"><span className="eyebrow">راسل الدعم</span><h2>اكتب ما تحتاجه</h2><p className="muted small">للطلبات الحساسة استخدم بريد الأسرة الفقيد إن أمكن، ولا ترسل مستندات هوية إلا إذا طُلبت عبر قناة موثقة.</p><ActionForm action={supportAction}><Field label="الاسم"><input className="input" name="name" defaultValue={user?.name ?? ""} required /></Field><Field label="البريد"><input className="input" name="email" type="email" defaultValue={user?.email ?? ""} required dir="ltr" /></Field><Field label="الموضوع"><input className="input" name="subject" required maxLength={160} /></Field><Field label="الرسالة"><textarea className="textarea" name="message" required minLength={10} maxLength={3000} /></Field><SubmitButton pending="جارٍ الإرسال…">إرسال إلى الدعم</SubmitButton></ActionForm></div></Reveal></div></section>
  </PageShell>;
}
