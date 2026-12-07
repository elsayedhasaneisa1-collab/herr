import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { memorials, users } from "@/db/schema";
import { Badge, Pagination } from "@/components/ui";
import { adminMemorialAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminMemorialsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const limit = 20;
  const [rows, countRows] = await Promise.all([
    db.select({ memorial: memorials, owner: users.email }).from(memorials).innerJoin(users, eq(users.id, memorials.ownerId)).orderBy(desc(memorials.createdAt)).limit(limit).offset((page - 1) * limit),
    db.select({ count: sql<number>`count(*)::int` }).from(memorials),
  ]);
  return <section className="panel"><div className="panel-head"><h2>إدارة الصفحات</h2><span className="muted small">الحذف نهائي</span></div><div className="table-wrap"><table className="data-table"><thead><tr><th>الصفحة</th><th>المالك</th><th>الحالة</th><th>الخصوصية</th><th>إجراءات</th></tr></thead><tbody>{rows.map(({ memorial, owner }) => <tr key={memorial.id}><td><strong>{memorial.fullName}</strong><br /><span className="muted small">/{memorial.slug}</span></td><td dir="ltr">{owner}</td><td><Badge tone={memorial.status === "published" ? "success" : memorial.status === "archived" ? "danger" : "warning"}>{memorial.status === "published" ? "منشورة" : memorial.status === "archived" ? "مؤرشفة" : "مسودة"}</Badge></td><td>{memorial.visibility === "public" ? "عامة" : memorial.visibility === "private" ? "خاصة" : "برابط"}</td><td><div className="admin-actions">{memorial.status === "published" ? <form action={adminMemorialAction}><input type="hidden" name="id" value={memorial.id} /><input type="hidden" name="mode" value="draft" /><button className="btn btn-quiet" type="submit">إيقاف النشر</button></form> : <form action={adminMemorialAction}><input type="hidden" name="id" value={memorial.id} /><input type="hidden" name="mode" value="published" /><button className="btn btn-quiet" type="submit">نشر</button></form>}<form action={adminMemorialAction}><input type="hidden" name="id" value={memorial.id} /><input type="hidden" name="mode" value="archived" /><button className="btn btn-quiet" type="submit">أرشفة</button></form><form action={adminMemorialAction}><input type="hidden" name="id" value={memorial.id} /><input type="hidden" name="mode" value="delete" /><button className="btn btn-danger" type="submit">حذف</button></form></div></td></tr>)}</tbody></table></div><Pagination page={page} totalPages={Math.ceil((countRows[0]?.count ?? 0) / limit)} basePath="/admin/memorials" /></section>;
}