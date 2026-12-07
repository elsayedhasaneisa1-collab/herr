import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Honeypot, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { loginAction } from "@/app/auth/actions";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return <AuthShell title="مرحبًا بعودتك" intro="أدخل إلى أرشيفك لإدارة السير والرسائل والذكريات التي تنتظر مراجعة الأسرة.">
    <ActionForm action={loginAction}>
      <Honeypot /><input type="hidden" name="next" value={next} />
      <Field label="البريد الإلكتروني"><input className="input" name="email" type="email" autoComplete="email" required dir="ltr" /></Field>
      <Field label="كلمة المرور"><input className="input" name="password" type="password" autoComplete="current-password" required dir="ltr" /></Field>
      <div className="form-footer-link"><Link href="/auth/forgot">نسيت كلمة المرور؟</Link></div>
      <SubmitButton pending="جارٍ الدخول…" className="btn btn-primary btn-lg btn-block">تسجيل الدخول</SubmitButton>
    </ActionForm>
    <p className="auth-switch">جديد في سيرتنا؟ <Link href={`/auth/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>أنشئ حسابًا مجانيًا</Link></p>
  </AuthShell>;
}
