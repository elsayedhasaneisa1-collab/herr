import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site-header";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { reportMemorialAction } from "@/app/m/actions";

export const metadata: Metadata = { title: "الإبلاغ عن محتوى أو طلب إزالة", robots: { index: false, follow: false } };

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PageShell><section className="auth-page"><div className="auth-card">
    <span className="eyebrow">الأمانة قبل كل شيء</span><h1>بلاغ أو طلب إزالة</h1><p>استخدم هذا النموذج للإبلاغ عن انتحال شخصية، أو صور دون تصريح، أو معلومات تسيء إلى الفقيد أو أسرته.</p>
    <ActionForm action={reportMemorialAction}><input type="hidden" name="slug" value={slug} />
      <Field label="سبب البلاغ"><select className="select" name="reason" required><option value="">اختر السبب</option><option>انتحال شخصية أو صفحة غير مصرح بها</option><option>صور أو تسجيلات دون تصريح</option><option>معلومات شخصية حساسة</option><option>محتوى مسيء أو غير لائق</option><option>طلب إزالة من أسرة الفقيد</option><option>سبب آخر</option></select></Field>
      <Field label="التفاصيل" hint="اذكر ما يحتاجه الفريق للمراجعة دون نشر بيانات حساسة إضافية."><textarea className="textarea" name="details" required minLength={10} maxLength={2000} /></Field>
      <Field label="اسمك (اختياري)"><input className="input" name="reporterName" maxLength={80} /></Field>
      <Field label="بريد للتواصل (اختياري)"><input className="input" name="reporterEmail" type="email" dir="ltr" /></Field>
      <SubmitButton pending="جارٍ تسجيل البلاغ…">إرسال البلاغ</SubmitButton>
    </ActionForm>
    <p className="auth-switch"><Link href={`/m/${slug}`}>العودة إلى الصفحة</Link></p>
  </div></section></PageShell>;
}