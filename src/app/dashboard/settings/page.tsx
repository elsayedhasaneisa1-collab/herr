import { eq } from "drizzle-orm";
import { Bell, Download, KeyRound, Trash2, UserRound } from "lucide-react";
import { db } from "@/db";
import { memorials } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { changePasswordAction, updateProfileAction } from "@/app/auth/actions";
import { deleteAccountAction } from "@/app/dashboard/account-actions";
import { transferOwnershipAction } from "@/app/dashboard/family-actions";
import { PushSettings } from "@/components/push-settings";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const owned = await db.select({ id: memorials.id, fullName: memorials.fullName }).from(memorials).where(eq(memorials.ownerId, user.id));
  return <><Reveal><div className="dashboard-head"><div><span className="eyebrow">الحساب والخصوصية</span><h1>إعدادات الحساب</h1><p>بياناتك وصفحاتك ملكك. يمكنك تعديلها أو تصديرها أو حذفها.</p></div></div></Reveal>
    <div className="help-grid">
      <div><section className="panel"><div className="panel-head"><h2><UserRound size={17} style={{ verticalAlign: "middle", marginLeft: 8 }} />الملف الشخصي</h2></div><ActionForm action={updateProfileAction}><Field label="الاسم"><input className="input" name="name" defaultValue={user.name} required /></Field><Field label="الهاتف (اختياري)"><input className="input" name="phone" defaultValue={user.phone ?? ""} dir="ltr" /></Field><Field label="البريد"><input className="input" value={user.email} disabled dir="ltr" /></Field><SubmitButton pending="جارٍ الحفظ…">حفظ البيانات</SubmitButton></ActionForm></section>
        <section className="panel"><div className="panel-head"><h2><KeyRound size={17} style={{ verticalAlign: "middle", marginLeft: 8 }} />كلمة المرور</h2></div><ActionForm action={changePasswordAction}><Field label="الحالية"><input className="input" name="current" type="password" required dir="ltr" /></Field><Field label="الجديدة" hint="10 أحرف على الأقل، وفيها حرف ورقم."><input className="input" name="next" type="password" required minLength={10} dir="ltr" /></Field><SubmitButton pending="جارٍ التحديث…">تغيير كلمة المرور</SubmitButton></ActionForm></section>
        {owned.length > 0 && <section className="panel"><div className="panel-head"><h2>نقل ملكية صفحة</h2></div><p className="muted small">النقل يعطي الإدارة الكاملة للفرد الذي تختاره. يجب أن يكون لديه حساب مسبق بنفس البريد.</p><ActionForm action={transferOwnershipAction}><Field label="الصفحة"><select className="select" name="memorialId">{owned.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}</select></Field><Field label="بريد المالك الجديد"><input className="input" name="email" type="email" required dir="ltr" /></Field><SubmitButton pending="جارٍ النقل…">نقل الملكية</SubmitButton></ActionForm></section>}
      </div>
      <div><section className="panel"><div className="panel-head"><h2><Bell size={17} style={{ verticalAlign: "middle", marginLeft: 8 }} />الإشعارات</h2></div><PushSettings /></section>
        <section className="panel"><div className="panel-head"><h2><Download size={17} style={{ verticalAlign: "middle", marginLeft: 8 }} />تصدير البيانات</h2></div><p className="muted small">ملف JSON يحتوي على الحساب والصفحات المملوكة والمساهمات والخط الزمني والوسائط الوصفية.</p><a className="btn btn-quiet" href="/api/account/export">تنزيل نسخة بياناتي</a></section>
        <section className="panel" style={{ borderColor: "var(--danger)" }}><div className="panel-head"><h2 style={{ color: "var(--danger)" }}><Trash2 size={17} style={{ verticalAlign: "middle", marginLeft: 8 }} />حذف الحساب نهائيًا</h2></div><p className="muted small">يحذف الحساب والصفحات المملوكة والملفات المرتبطة بها. الصفحات التي نقلت ملكيتها لا تُحذف. لا يمكن التراجع.</p><ActionForm action={deleteAccountAction}><Field label="اكتب بريدك للتأكيد"><input className="input" name="confirmation" required dir="ltr" /></Field><Field label="كلمة المرور"><input className="input" name="password" type="password" required dir="ltr" /></Field><SubmitButton className="btn btn-danger" pending="جارٍ الحذف…">حذف حسابي وبياناتي</SubmitButton></ActionForm></section>
      </div>
    </div>
  </>;
}
