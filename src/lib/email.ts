import { absoluteUrl } from "@/lib/utils";

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = absoluteUrl(`/auth/reset?token=${encodeURIComponent(token)}`);
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") console.info(`[password-reset] ${email}: ${resetUrl}`);
    return { delivered: false, reason: "EMAIL_NOT_CONFIGURED" as const };
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Seeratna <onboarding@resend.dev>",
      to: [email],
      subject: "استعادة كلمة المرور — سيرتنا",
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8"><h2>استعادة كلمة المرور</h2><p>استخدم الرابط التالي خلال ساعة واحدة. إذا لم تطلبه فتجاهل هذه الرسالة.</p><p><a href="${resetUrl}">تعيين كلمة مرور جديدة</a></p></div>`,
    }),
  });
  return { delivered: response.ok, reason: response.ok ? null : "EMAIL_PROVIDER_ERROR" as const };
}

export async function sendFamilyInviteEmail(email: string, familyName: string, token: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { delivered: false };
  const inviteUrl = absoluteUrl(`/family/invite?token=${encodeURIComponent(token)}`);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Seeratna <onboarding@resend.dev>",
      to: [email],
      subject: `دعوة للانضمام إلى ${familyName} في سيرتنا`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8"><p>دُعيت للمشاركة في أرشيف <strong>${familyName}</strong>.</p><p><a href="${inviteUrl}">قبول الدعوة</a></p></div>`,
    }),
  });
  return { delivered: response.ok };
}