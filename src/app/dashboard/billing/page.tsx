import Link from "next/link";
import { asc } from "drizzle-orm";
import { ArrowLeft, Check } from "lucide-react";
import { db } from "@/db";
import { plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensurePlans, getUserPlan } from "@/lib/plans";
import { formatMoney } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Field, StatCard } from "@/components/ui";
import { cancelSubscriptionAction, getPaymentSettings, latestSubscription, paymentHistory, requestPlanAction } from "@/app/dashboard/billing-actions";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const user = await getCurrentUser();
  if (!user) return null;
  await ensurePlans();
  const { plan: selectedPlan = "legacy" } = await searchParams;
  const [allPlans, currentPlan, subscriptions, payments, settings] = await Promise.all([db.select().from(plans).orderBy(asc(plans.sortOrder)), getUserPlan(user.id), latestSubscription(user.id), paymentHistory(user.id), getPaymentSettings()]);
  const paidPlans = allPlans.filter((plan) => plan.code !== "free");
  const chosen = paidPlans.find((plan) => plan.code === selectedPlan) ?? paidPlans[0];
  const configured = Boolean(settings.instapay || settings.wallet);
  return <><Reveal><div className="dashboard-head"><div><span className="eyebrow">الاشتراك والمساحة</span><h1>الباقة والمدفوعات</h1><p>انتهاء اشتراك مدفوع لا يحذف سيرة أساسية ولا يوقف الدعاء.</p></div></div></Reveal>
    <div className="stats-grid"><StatCard label="الباقة الحالية" value={currentPlan.name} /><StatCard label="الصفحات المسموحة" value={currentPlan.limits.memorials ?? 1} /><StatCard label="التخزين" value={`${currentPlan.limits.storageMb ?? 50} MB`} /><StatCard label="الدفع" value={configured ? "يدوي موثق" : "غير مُفعّل"} /></div>
    <section className="panel"><div className="panel-head"><div><span className="eyebrow">اختر ما يناسب الأسرة</span><h2>ترقية الأرشيف</h2></div></div>
      <div className="row-actions" style={{ marginBottom: 28 }}>{paidPlans.map((plan) => <Link key={plan.code} className={`btn ${chosen.code === plan.code ? "btn-primary" : "btn-quiet"}`} href={`?plan=${plan.code}`}>{plan.name}</Link>)}</div>
      {!configured && <div className="notice">الدفع اليدوي غير مُفعّل في هذه البيئة. يستطيع مدير المنصة إدخال بيانات InstaPay أو المحفظة من لوحة الإدارة. يمكنك الاستمرار بالباقة المجانية دون أي قيد على الدعاء.</div>}
      <div className="form-grid"><div><h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 500 }}>{chosen.name}</h3><p className="muted small">{chosen.description}</p><ul className="feature-list">{chosen.features.map((feature) => <li key={feature}><Check size={13} style={{ color: "var(--earth)", marginTop: 6 }} />{feature}</li>)}</ul></div>
        <ActionForm action={requestPlanAction}><input type="hidden" name="plan" value={chosen.code} /><Field label="دورة الدفع"><select className="select" name="interval"><option value="yearly">سنوي — {formatMoney(chosen.yearlyPrice)}</option><option value="monthly">شهري — {formatMoney(chosen.monthlyPrice)}</option><option value="lifetime">لمرة واحدة — {formatMoney(chosen.lifetimePrice)}</option></select></Field><Field label="وسيلة الدفع"><select className="select" name="method"><option value="instapay" disabled={!settings.instapay}>InstaPay {settings.instapay ? `(${settings.instapay})` : "— غير مُفعّل"}</option><option value="wallet" disabled={!settings.wallet}>محفظة إلكترونية {settings.wallet ? `(${settings.wallet})` : "— غير مُفعّل"}</option></select></Field>{settings.instructions && <p className="muted small">{settings.instructions}</p>}<SubmitButton pending="جارٍ تسجيل الطلب…">طلب الباقة<ArrowLeft size={14} /></SubmitButton><p className="field-hint">الدفع اليدوي يبقى معلقًا حتى يطابق الفريق التحويل مع رقم العملية.</p></ActionForm>
      </div>
    </section>
    <section className="panel"><div className="panel-head"><h2>الاشتراكات</h2></div>{subscriptions.length === 0 ? <p className="muted">لا يوجد اشتراك مدفوع.</p> : <div className="table-wrap"><table className="data-table"><thead><tr><th>الباقة</th><th>الدورة</th><th>الحالة</th><th>تنتهي</th><th></th></tr></thead><tbody>{subscriptions.map(({ subscription, plan }) => <tr key={subscription.id}><td>{plan.name}</td><td>{subscription.interval === "yearly" ? "سنوي" : subscription.interval === "monthly" ? "شهري" : "مدى الحياة"}</td><td><Badge tone={subscription.status === "active" ? "success" : subscription.status === "pending" ? "warning" : "neutral"}>{subscription.status === "active" ? "نشط" : subscription.status === "pending" ? "بانتظار الدفع" : subscription.status === "cancelled" ? "ملغى" : subscription.status}</Badge></td><td>{subscription.currentPeriodEnd ? new Intl.DateTimeFormat("ar-EG").format(subscription.currentPeriodEnd) : "—"}</td><td>{subscription.status === "active" && <form action={cancelSubscriptionAction}><input type="hidden" name="id" value={subscription.id} /><button className="btn btn-danger btn-sm" type="submit">إلغاء التجديد</button></form>}</td></tr>)}</tbody></table></div>}</section>
    <section className="panel"><div className="panel-head"><h2>سجل الدفع</h2></div>{payments.length === 0 ? <p className="muted">لا توجد عمليات دفع.</p> : <div className="table-wrap"><table className="data-table"><thead><tr><th>المرجع</th><th>المبلغ</th><th>الوسيلة</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td dir="ltr">{payment.reference}</td><td>{formatMoney(payment.amount)}</td><td>{payment.method === "instapay" ? "InstaPay" : "محفظة"}</td><td><Badge tone={payment.status === "paid" ? "success" : payment.status === "pending" ? "warning" : "danger"}>{payment.status === "paid" ? "مدفوع" : payment.status === "pending" ? "قيد المراجعة" : payment.status === "failed" ? "فشل" : "مسترد"}</Badge></td><td>{new Intl.DateTimeFormat("ar-EG").format(payment.createdAt)}</td></tr>)}</tbody></table></div>}</section>
  </>;
}
