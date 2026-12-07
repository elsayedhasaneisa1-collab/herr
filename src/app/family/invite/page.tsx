import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { families, familyMembers } from "@/db/schema";
import { getCurrentUser, hashToken } from "@/lib/auth";
import { PageShell } from "@/components/site-header";
import { SubmitButton } from "@/components/forms";
import { acceptInvitationAction } from "@/app/dashboard/family-actions";

export const dynamic = "force-dynamic";

export default async function AcceptInvitePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const [invite] = await db.select({ member: familyMembers, family: families }).from(familyMembers).innerJoin(families, eq(families.id, familyMembers.familyId)).where(and(eq(familyMembers.inviteTokenHash, hashToken(token)), eq(familyMembers.status, "invited"))).limit(1);
  const user = await getCurrentUser();
  const next = `/family/invite?token=${encodeURIComponent(token)}`;
  return <PageShell footer={false}><section className="auth-page"><div className="auth-card">
    <span className="eyebrow">دعوة عائلية</span>
    {!invite ? <><h1>الدعوة غير صالحة</h1><p>ربما تم قبولها أو إلغاؤها. اطلب من مدير العائلة إرسال دعوة جديدة.</p><Link className="btn btn-primary" href="/dashboard">الذهاب إلى حسابي</Link></> : <>
      <h1>دعوة إلى {invite.family.name}</h1><p>هذه الدعوة موجهة إلى <strong dir="ltr">{invite.member.email}</strong> بصلاحية {invite.member.role === "editor" ? "محرر" : "مشاهد"}.</p>
      {!user ? <><p>سجل الدخول بنفس البريد أو أنشئ حسابًا به لقبول الدعوة.</p><div className="hero-actions"><Link className="btn btn-primary" href={`/auth/login?next=${encodeURIComponent(next)}`}>تسجيل الدخول</Link><Link className="btn btn-quiet" href={`/auth/register?next=${encodeURIComponent(next)}`}>إنشاء حساب</Link></div></> : user.email.toLowerCase() !== invite.member.email ? <p className="form-message error">أنت مسجل حاليًا بالبريد {user.email}. سجّل الخروج ثم ادخل بالبريد المدعو.</p> : <form action={acceptInvitationAction}><input type="hidden" name="token" value={token} /><SubmitButton pending="جارٍ قبول الدعوة…">قبول الدعوة</SubmitButton></form>}
    </>}
  </div></section></PageShell>;
}