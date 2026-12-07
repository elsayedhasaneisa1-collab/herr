import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { forgotPasswordAction } from "@/app/auth/actions";

export const metadata: Metadata = { title: "استعادة كلمة المرور" };

export default function ForgotPasswordPage() {
  return <AuthShell title="استعادة الوصول" intro="اكتب بريدك وسنرسل رابطًا صالحًا لمدة ساعة إذا كان الحساب موجودًا.">
    <ActionForm action={forgotPasswordAction}><Field label="البريد الإلكتروني"><input className="input" name="email" type="email" required dir="ltr" /></Field><SubmitButton pending="جارٍ الإرسال…" className="btn btn-primary btn-lg btn-block">إرسال تعليمات الاستعادة</SubmitButton></ActionForm>
    <p className="auth-switch"><Link href="/auth/login">العودة إلى تسجيل الدخول</Link></p>
  </AuthShell>;
}
