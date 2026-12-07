import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans, subscriptions, users } from "@/db/schema";
import { Badge } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import { confirmPaymentAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const [rows, subscriptionRows] = await Promise.all([
    db.select({ payment: payments, email: users.email }).from(payments).innerJoin(users, eq(users.id, payments.userId)).orderBy(desc(payments.createdAt)).limit(100),
    db.select({ subscription: subscriptions, plan: plans, email: users.email }).from(subscriptions).innerJoin(plans, eq(plans.id, subscriptions.planId)).innerJoin(users, eq(users.id, subscriptions.userId)).orderBy(desc(subscriptions.createdAt)).limit(100),
  ]);
  return <><section className="panel"><div className="panel-head"><h2>عمليات الدفع</h2><span className="muted small">طابق المبلغ والمرجع قبل التأكيد</span></div>{rows.length === 0 ? <p className="muted">لا توجد عمليات.</p> : <div className="table-wrap"><table className="data-table"><thead><tr><th>المرجع</th><th>المستخدم</th><th>المبلغ</th><th>الوسيلة</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>{rows.map(({ payment, email }) => <tr key={payment.id}><td dir="ltr">{payment.reference}</td><td dir="ltr">{email}</td><td>{formatMoney(payment.amount)}</td><td>{payment.method === "instapay" ? "InstaPay" : "محفظة"}</td><td><Badge tone={payment.status === "paid" ? "success" : payment.status === "pending" ? "warning" : "danger"}>{payment.status === "paid" ? "مدفوع" : payment.status === "pending" ? "بانتظار التحقق" : payment.status === "failed" ? "فشل" : "مسترد"}</Badge></td><td>{payment.status === "pending" && <div className="admin-actions"><form action={confirmPaymentAction}><input type="hidden" name="id" value={payment.id} /><input type="hidden" name="decision" value="paid" /><button className="btn btn-primary" type="submit">تأكيد الدفع</button></form><form action={confirmPaymentAction}><input type="hidden" name="id" value={payment.id} /><input type="hidden" name="decision" value="fail" /><button className="btn btn-danger" type="submit">رفض</button></form></div>}</td></tr>)}</tbody></table></div>}</section>
    <section className="panel"><div className="panel-head"><h2>الاشتراكات</h2></div><div className="table-wrap"><table className="data-table"><thead><tr><th>المستخدم</th><th>الباقة</th><th>الدورة</th><th>الحالة</th><th>النهاية</th></tr></thead><tbody>{subscriptionRows.map(({ subscription, plan, email }) => <tr key={subscription.id}><td dir="ltr">{email}</td><td>{plan.name}</td><td>{subscription.interval}</td><td><Badge tone={subscription.status === "active" ? "success" : subscription.status === "pending" ? "warning" : "neutral"}>{subscription.status}</Badge></td><td>{subscription.currentPeriodEnd ? new Intl.DateTimeFormat("ar-EG").format(subscription.currentPeriodEnd) : "مدى الحياة"}</td></tr>)}</tbody></table></div></section></>;
}