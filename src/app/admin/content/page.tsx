import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { charities, memorials, siteContent } from "@/db/schema";
import { Field } from "@/components/ui";
import { savePaymentSettingsAction, savePlatformSettingsAction, verifyCharityAction } from "@/app/admin/actions";
import type { PaymentSettings } from "@/app/dashboard/billing-actions";

export const dynamic = "force-dynamic";
type PlatformSettings = { announcement?: string; supportEmail?: string; registrationOpen?: boolean; themes?: string[]; defaultTheme?: string };

export default async function AdminContentPage() {
  const [paymentRow, platformRow, charityRows] = await Promise.all([
    db.select().from(siteContent).where(eq(siteContent.key, "payment_settings")).limit(1),
    db.select().from(siteContent).where(eq(siteContent.key, "platform_settings")).limit(1),
    db.select({ charity: charities, memorial: memorials.fullName }).from(charities).innerJoin(memorials, eq(memorials.id, charities.memorialId)).orderBy(desc(charities.createdAt)).limit(100),
  ]);
  const payment = (paymentRow[0]?.value ?? {}) as PaymentSettings;
  const platform = (platformRow[0]?.value ?? {}) as PlatformSettings;
  const themes = [["oasis", "الواحة"], ["clay", "الطين"], ["night", "السكينة"], ["paper", "الورق"]];
  return <><section className="panel"><div className="panel-head"><h2>وسائل الدفع اليدوية</h2></div><p className="muted small">أدخل بيانات حساب التاجر الحقيقي فقط. تبقى العمليات معلقة حتى يطابقها مدير مالي.</p><form action={savePaymentSettingsAction}><div className="form-grid"><Field label="معرّف InstaPay"><input className="input" name="instapay" defaultValue={payment.instapay ?? ""} dir="ltr" placeholder="name@instapay" /></Field><Field label="رقم المحفظة"><input className="input" name="wallet" defaultValue={payment.wallet ?? ""} dir="ltr" /></Field></div><Field label="تعليمات التحويل"><textarea className="textarea" name="instructions" defaultValue={payment.instructions ?? ""} maxLength={1500} /></Field><button className="btn btn-primary" type="submit">حفظ وسائل الدفع</button></form></section>
    <section className="panel"><div className="panel-head"><h2>إعدادات المنصة والتصميمات</h2></div><form action={savePlatformSettingsAction}><Field label="إعلان هادئ أعلى الموقع (اختياري)"><input className="input" name="announcement" defaultValue={platform.announcement ?? ""} maxLength={300} /></Field><div className="form-grid"><Field label="بريد الدعم"><input className="input" name="supportEmail" type="email" defaultValue={platform.supportEmail ?? ""} dir="ltr" /></Field><Field label="التصميم الافتراضي"><select className="select" name="defaultTheme" defaultValue={platform.defaultTheme ?? "oasis"}>{themes.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></Field></div><fieldset className="field"><span className="field-label">التصميمات المتاحة للمستخدمين</span>{themes.map(([value, label]) => <label className="checkbox-row" key={value}><input type="checkbox" name="themes" value={value} defaultChecked={platform.themes?.includes(value) ?? true} /><span>{label}</span></label>)}</fieldset><label className="checkbox-row"><input type="checkbox" name="registrationOpen" defaultChecked={platform.registrationOpen ?? true} /><span>السماح بالتسجيل الجديد</span></label><button className="btn btn-primary" type="submit">حفظ الإعدادات</button></form></section>
    <section className="panel"><div className="panel-head"><h2>توثيق الأعمال الخيرية</h2></div>{charityRows.length === 0 ? <p className="muted">لا توجد أعمال مضافة.</p> : charityRows.map(({ charity, memorial }) => <article className="post-card" key={charity.id} style={{ marginBottom: 10 }}><div className="panel-head"><div><strong>{charity.title}</strong><p className="muted small">{memorial} · {charity.organization}</p></div><form action={verifyCharityAction}><input type="hidden" name="id" value={charity.id} /><input type="hidden" name="verified" value={charity.verified ? "no" : "yes"} /><button className={`btn ${charity.verified ? "btn-danger" : "btn-primary"}`} type="submit">{charity.verified ? "إلغاء التوثيق" : "توثيق العمل"}</button></form></div><p>{charity.description}</p>{charity.externalUrl && <a className="text-link" href={charity.externalUrl} target="_blank" rel="noopener noreferrer">فتح مصدر التوثيق</a>}</article>)}</section></>;
}