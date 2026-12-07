import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { resetPasswordAction } from "@/app/auth/actions";

export const metadata: Metadata = { title: "تعيين كلمة مرور جديدة" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <AuthShell title="كلمة مرور جديدة" intro="اختر كلمة مرور قوية لم تستخدمها في موقع آخر. سيتم إنهاء الجلسات السابقة بعد التغيير.">
    <ActionForm action={resetPasswordAction}><input type="hidden" name="token" value={token} /><Field label="كلمة المرور الجديدة" hint="10 أحرف على الأقل، وفيها حرف ورقم."><input className="input" name="password" type="password" required minLength={10} dir="ltr" /></Field><SubmitButton pending="جارٍ الحفظ…" className="btn btn-primary btn-lg btn-block">حفظ كلمة المرور</SubmitButton></ActionForm>
    <p className="auth-switch"><Link href="/auth/login">الذهاب إلى تسجيل الدخول</Link></p>
  </AuthShell>;
}
