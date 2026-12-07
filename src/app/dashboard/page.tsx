import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { ArrowLeft, Plus } from "lucide-react";
import { db } from "@/db";
import { memorials, posts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { Badge, EmptyState, StatCard } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { DashboardGreeting } from "./layout";
import { eq } from "drizzle-orm";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const params = await searchParams;
  const items = await db.select().from(memorials).where(eq(memorials.ownerId, user.id)).orderBy(desc(memorials.updatedAt));
  const ids = items.map((item) => item.id);
  const pendingPosts = ids.length ? await db.select({ count: sql<number>`count(*)::int` }).from(posts).where(sql`${posts.memorialId} IN ${ids} AND ${posts.status} = 'pending'`) : [{ count: 0 }];
  const published = items.filter((item) => item.status === "published").length;
  return <><Reveal><div className="dashboard-head"><div><span className="eyebrow">مساحة الأسرة</span><h1><DashboardGreeting name={user.name} /></h1><p>كل ما تركه الأسرة والأصدقاء، وما يحتاج إلى مراجعتك، في مكان واحد.</p></div><Link className="btn btn-primary" href="/dashboard/memorials/new"><Plus size={16} />صفحة تذكارية جديدة</Link></div></Reveal>
    {params.welcome && <div className="notice">أهلًا بك في سيرتنا. ابدأ بالأساسيات، ولن تظهر أي صفحة للعائلة قبل أن تختار نشرها.</div>}
    <div className="stats-grid"><StatCard label="صفحاتي" value={items.length} note="مسودات ومنشورة" /><StatCard label="منشورة" value={published} note="متاحة للمشاركة" /><StatCard label="بانتظار المراجعة" value={pendingPosts[0]?.count ?? 0} note="رسائل وذكريات" /><StatCard label="الأرشيف" value={items.length ? "حيّ" : "بدايته"} note="يُحفظ على مهل" /></div>
    <section className="panel"><div className="panel-head"><h2>صفحات الذكرى</h2><Link href="/dashboard/memorials/new">إضافة صفحة <ArrowLeft size={13} /></Link></div>
      {items.length === 0 ? <EmptyState title="لم تبدأ صفحة بعد" text="ابدأ بالاسم والسيرة. يمكنك حفظ الصفحة كمسودة خاصة والدعوة للمشاركة لاحقًا." action={<Link className="btn btn-primary" href="/dashboard/memorials/new">أنشئ أول صفحة</Link>} /> : <div className="memorial-list">{items.map((item) => <article className="memorial-row" key={item.id}><div className="memorial-thumb">{item.portraitUrl ? <img src={item.portraitUrl} alt="" /> : item.fullName.charAt(0)}</div><div><h3>{item.fullName}</h3><p>/{item.slug}</p><Badge tone={item.status === "published" ? "success" : "warning"}>{item.status === "published" ? "منشورة" : "مسودة"}</Badge><Badge>{item.visibility === "public" ? "عامة" : item.visibility === "private" ? "خاصة" : "برابط فقط"}</Badge></div><div className="row-actions"><Link className="btn btn-quiet btn-sm" href={`/dashboard/memorials/${item.id}`}>إدارة الصفحة</Link>{item.status === "published" && <Link className="btn btn-ghost btn-sm" href={`/m/${item.slug}`} target="_blank">عرض <ArrowLeft size={13} /></Link>}</div></article>)}</div>}
    </section>
  </>;
}
