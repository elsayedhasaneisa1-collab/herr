import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Honeypot, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { registerAction } from "@/app/auth/actions";

export const metadata: Metadata = { title: "إنشاء حساب" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return <AuthShell title="لنبدأ الحكاية" intro="أنشئ حسابك واحفظ مسودة الصفحة. لن تظهر أي ذكرى للعائلة قبل أن تختار أنت نشرها.">
    <ActionForm action={registerAction}>
      <Honeypot /><input type="hidden" name="next" value={next} />
      <Field label="الاسم"><input className="input" name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder="اسمك الكريم" /></Field>
      <Field label="البريد الإلكتروني"><input className="input" name="email" type="email" autoComplete="email" required maxLength={160} placeholder="name@example.com" dir="ltr" /></Field>
      <Field label="كلمة المرور" hint="10 أحرف على الأقل، وفيها حرف ورقم."><input className="input" name="password" type="password" autoComplete="new-password" required minLength={10} dir="ltr" /></Field>
      <label className="checkbox-row"><input type="checkbox" required name="consent" /><span>أقر بأنني مخول بإدارة الصفحة، وأوافق على <Link className="text-link" href="/terms">الشروط</Link> و<Link className="text-link" href="/privacy">سياسة الخصوصية</Link>.</span></label>
      <SubmitButton pending="جارٍ إنشاء الحساب…" className="btn btn-primary btn-lg btn-block">إنشاء الحساب</SubmitButton>
    </ActionForm>
    <p className="auth-switch">لديك حساب بالفعل؟ <Link href={`/auth/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>سجّل الدخول</Link></p>
  </AuthShell>;
}
