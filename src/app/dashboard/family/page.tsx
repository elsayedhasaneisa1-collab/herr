import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { families, familyMembers, memorials } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Field } from "@/components/ui";
import { EmptyState } from "@/components/site-header";
import { attachMemorialAction, createFamilyAction, inviteMemberAction, updateFamilyMemberAction } from "@/app/dashboard/family-actions";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function FamilyDashboardPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const { created } = await searchParams;
  const memberships = await db.select({ member: familyMembers, family: families }).from(familyMembers).innerJoin(families, eq(families.id, familyMembers.familyId)).where(and(eq(familyMembers.userId, user.id), eq(familyMembers.status, "active"))).orderBy(desc(families.createdAt));
  const familyIds = memberships.map((row) => row.family.id);
  const [members, ownedMemorials] = await Promise.all([
    familyIds.length ? db.select().from(familyMembers).where(inArray(familyMembers.familyId, familyIds)) : [],
    db.select().from(memorials).where(eq(memorials.ownerId, user.id)).orderBy(desc(memorials.updatedAt)),
  ]);
  return <><Reveal><div className="dashboard-head"><div><span className="eyebrow">الأرشيف المشترك</span><h1>العائلة والذاكرة</h1><p>اجمع صفحات أسرتك في مكان واحد، وحدد من يدير ومن يشاهد دون مشاركة كلمة المرور.</p></div></div></Reveal>
    {created && <div className="notice">تم إنشاء الصفحة العائلية. أضف الصفحات التذكارية ثم ادعُ أسرتك.</div>}
    <details className="panel"><summary style={{ cursor: "pointer", fontFamily: "var(--font-display)", fontSize: "1.4rem" }}>إنشاء مساحة عائلية جديدة</summary><div style={{ marginTop: 24 }}><ActionForm action={createFamilyAction}><div className="form-grid"><Field label="اسم العائلة"><input className="input" name="name" required placeholder="عائلة أحمد" /></Field><Field label="الرابط (اختياري)"><input className="input" name="slug" dir="ltr" /></Field></div><Field label="وصف قصير"><textarea className="textarea" name="description" maxLength={1200} /></Field><SubmitButton pending="جارٍ الإنشاء…">إنشاء المساحة</SubmitButton></ActionForm></div></details>
    {memberships.length === 0 ? <EmptyState title="لا توجد مساحة عائلية بعد" text="المساحة العائلية تجمع أكثر من صفحة وتتيح إدارة مشتركة دون مشاركة كلمة المرور." /> : memberships.map(({ family, member }) => <section className="panel" key={family.id}>
      <div className="panel-head"><div><span className="eyebrow">/{family.slug}</span><h2>{family.name}</h2><span className="muted small">صلاحيتك: {member.role === "owner" ? "مالك" : member.role === "editor" ? "محرر" : "مشاهد"}</span></div><Link className="btn btn-quiet btn-sm" href={`/family/${family.slug}`} target="_blank">عرض الصفحة <ArrowLeft size={13} /></Link></div>
      {member.role !== "viewer" && <div className="form-grid"><form action={attachMemorialAction}><Field label="ربط صفحة تذكارية"><select className="select" name="memorialId" required>{ownedMemorials.map((item) => <option value={item.id} key={item.id}>{item.fullName}</option>)}</select></Field><input type="hidden" name="familyId" value={family.id} /><button className="btn btn-primary" type="submit">ربط الصفحة</button></form>
        <div><h3 style={{ fontSize: ".78rem", marginBottom: 16 }}>دعوة فرد من الأسرة</h3><ActionForm action={inviteMemberAction}><input type="hidden" name="familyId" value={family.id} /><Field label="البريد"><input className="input" name="email" type="email" required dir="ltr" /></Field><Field label="الصلاحية"><select className="select" name="role"><option value="viewer">مشاهد</option><option value="editor">محرر</option></select></Field><SubmitButton pending="جارٍ إنشاء الدعوة…">دعوة</SubmitButton></ActionForm></div></div>}
      <div className="table-wrap"><table className="data-table"><thead><tr><th>البريد</th><th>الدور</th><th>الحالة</th>{member.role === "owner" && <th>إدارة</th>}</tr></thead><tbody>{members.filter((item) => item.familyId === family.id).map((item) => <tr key={item.id}><td>{item.email}</td><td>{item.role === "owner" ? "مالك" : item.role === "editor" ? "محرر" : "مشاهد"}</td><td><Badge tone={item.status === "active" ? "success" : item.status === "revoked" ? "danger" : "warning"}>{item.status === "active" ? "نشط" : item.status === "revoked" ? "ملغاة" : "مدعو"}</Badge></td>{member.role === "owner" && <td>{item.role !== "owner" && <div className="admin-actions"><form action={updateFamilyMemberAction}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="role" value={item.role === "editor" ? "viewer" : "editor"} /><button className="btn btn-quiet" type="submit">{item.role === "editor" ? "جعله مشاهدًا" : "جعله محررًا"}</button></form>{item.status !== "revoked" && <form action={updateFamilyMemberAction}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="mode" value="remove" /><button className="btn btn-danger" type="submit">إلغاء</button></form>}</div>}</td>}</tr>)}</tbody></table></div>
    </section>)}
  </>;
}
