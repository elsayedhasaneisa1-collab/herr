import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/db";
import { charities, media, memorials, posts, timelineEvents } from "@/db/schema";
import { canManageMemorial } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { absoluteUrl } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Field } from "@/components/ui";
import { CopyButton, PrintButton } from "@/components/copy-button";
import {
  addAudioAction,
  addCharityAction,
  addGalleryAction,
  addTimelineAction,
  backupAction,
  deleteMediaAction,
  deleteTimelineAction,
  moderatePostAction,
  publishMemorialAction,
  updateMemorialAction,
} from "@/app/dashboard/memorial-actions";

export const dynamic = "force-dynamic";
const tabs = [["content", "المحتوى"], ["media", "الصور والصوت"], ["timeline", "الخط الزمني"], ["charities", "الأعمال الخيرية"], ["moderation", "المراجعة"], ["share", "المشاركة وQR"]];

export default async function ManageMemorialPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; created?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const { id } = await params;
  const { tab = "content", created } = await searchParams;
  if (!(await canManageMemorial(user.id, id))) notFound();
  const [memorial] = await db.select().from(memorials).where(eq(memorials.id, id)).limit(1);
  if (!memorial) notFound();
  const [gallery, timeline, charityItems, contributionItems] = await Promise.all([
    db.select().from(media).where(eq(media.memorialId, id)).orderBy(desc(media.createdAt)),
    db.select().from(timelineEvents).where(eq(timelineEvents.memorialId, id)).orderBy(timelineEvents.sortOrder, timelineEvents.eventDate),
    db.select().from(charities).where(eq(charities.memorialId, id)).orderBy(desc(charities.createdAt)),
    db.select().from(posts).where(eq(posts.memorialId, id)).orderBy(desc(posts.createdAt)).limit(100),
  ]);
  const pageUrl = absoluteUrl(`/m/${memorial.slug}`);
  const qrUrl = absoluteUrl(`/q/${memorial.id}`);
  const qrData = await QRCode.toDataURL(qrUrl, { width: 720, margin: 2, errorCorrectionLevel: "H", color: { dark: "#194e4b", light: "#ffffff" } });
  return (
    <>
      <div className="dashboard-head"><div><span className="eyebrow">إدارة الصفحة</span><h1>{memorial.fullName}</h1><p>/{memorial.slug} · <Badge tone={memorial.status === "published" ? "success" : "warning"}>{memorial.status === "published" ? "منشورة" : "مسودة"}</Badge></p></div><div className="row-actions"><Link className="btn btn-quiet" href="/dashboard">كل الصفحات</Link>{memorial.status === "published" && <Link className="btn btn-primary" href={`/m/${memorial.slug}`} target="_blank">عرض الصفحة</Link>}</div></div>
      {created && <div className="notice">تم إنشاء الصفحة. يمكنك الآن إضافة الصور والخط الزمني ثم نشرها عندما تكون جاهزة.</div>}
      <nav className="dashboard-nav">{tabs.map(([key, label]) => <Link className={tab === key ? "active" : ""} href={`?tab=${key}`} key={key}>{label}</Link>)}</nav>

      {tab === "content" && <div className="panel"><div className="panel-head"><h2>بيانات الصفحة</h2><form action={publishMemorialAction}><input type="hidden" name="id" value={id} /><input type="hidden" name="mode" value={memorial.status === "published" ? "unpublish" : "publish"} /><button className={`btn ${memorial.status === "published" ? "btn-quiet" : "btn-primary"}`} type="submit">{memorial.status === "published" ? "إيقاف النشر" : "نشر الصفحة"}</button></form></div>
        <ActionForm action={updateMemorialAction}>
          <input type="hidden" name="id" value={id} />
          <div className="form-grid"><Field label="الاسم الكامل"><input className="input" name="fullName" defaultValue={memorial.fullName} required /></Field><Field label="الرابط"><input className="input" name="slug" defaultValue={memorial.slug} dir="ltr" required /></Field><Field label="تاريخ الميلاد"><input className="input" name="birthDate" type="date" defaultValue={memorial.birthDate ?? ""} /></Field><Field label="تاريخ الوفاة"><input className="input" name="deathDate" type="date" defaultValue={memorial.deathDate ?? ""} /></Field><Field label="مكان الميلاد"><input className="input" name="birthPlace" defaultValue={memorial.birthPlace ?? ""} /></Field><Field label="مكان الوفاة"><input className="input" name="deathPlace" defaultValue={memorial.deathPlace ?? ""} /></Field></div>
          <Field label="عبارة قصيرة"><input className="input" name="epitaph" defaultValue={memorial.epitaph ?? ""} maxLength={280} /></Field>
          <Field label="نبذة عن حياته"><textarea className="textarea" name="biography" defaultValue={memorial.biography ?? ""} maxLength={12000} /></Field>
          <Field label="سيرته الطيبة"><textarea className="textarea" name="legacy" defaultValue={memorial.legacy ?? ""} maxLength={8000} /></Field>
          <div className="form-grid"><Field label="استبدال الصورة"><input className="input" name="portrait" type="file" accept="image/jpeg,image/png,image/webp" /></Field><Field label="استبدال الغلاف"><input className="input" name="cover" type="file" accept="image/jpeg,image/png,image/webp" /></Field></div>
          <div className="form-grid"><Field label="التصميم"><select className="select" name="theme" defaultValue={memorial.theme}><option value="oasis">الواحة</option><option value="clay">الطين</option><option value="night">السكينة</option><option value="paper">الورق</option></select></Field></div>
          <Field label="الخصوصية"><select className="select" name="visibility" defaultValue={memorial.visibility}><option value="unlisted">كل من لديه الرابط</option><option value="private">الأسرة فقط</option><option value="public">عامة ومحركات البحث</option></select></Field>
          <label className="checkbox-row"><input type="checkbox" name="allowPrayers" defaultChecked={memorial.allowPrayers} /><span>قبول الأدعية</span></label>
          <label className="checkbox-row"><input type="checkbox" name="allowMemories" defaultChecked={memorial.allowMemories} /><span>قبول الذكريات</span></label>
          <label className="checkbox-row"><input type="checkbox" name="allowCondolences" defaultChecked={memorial.allowCondolences} /><span>قبول التعازي</span></label>
          <label className="checkbox-row"><input type="checkbox" name="moderationRequired" defaultChecked={memorial.moderationRequired} /><span>مراجعة المساهمات قبل الظهور</span></label>
          <SubmitButton pending="جارٍ الحفظ…">حفظ التعديلات</SubmitButton>
        </ActionForm>
      </div>}

      {tab === "media" && <><div className="panel"><div className="panel-head"><h2>إضافة صور</h2></div><form action={addGalleryAction}><input type="hidden" name="memorialId" value={id} /><Field label="صور المعرض" hint="حتى 8 صور في المرة. يتم ضغطها وتحويلها إلى WebP."><input className="input" type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple required /></Field><button className="btn btn-primary" type="submit">رفع الصور</button></form></div>
        <div className="panel"><div className="panel-head"><h2>إضافة تسجيل صوتي</h2></div><form action={addAudioAction}><input type="hidden" name="memorialId" value={id} /><Field label="ملف الصوت" hint="بموافقة أصحاب الصوت والأسرة. MP3 أو WAV أو OGG حتى 12 ميجابايت."><input className="input" type="file" name="audio" accept="audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4" required /></Field><button className="btn btn-primary" type="submit">رفع التسجيل</button></form></div>
        <div className="panel"><div className="panel-head"><h2>مكتبة الوسائط</h2><span className="muted small">{gallery.length} ملف</span></div>{gallery.length === 0 ? <p className="muted">لا توجد وسائط بعد.</p> : <div className="gallery-grid">{gallery.map((item) => <div key={item.id}>{item.kind === "image" ? <img src={`/api/media/${item.id}`} alt="" /> : <audio controls preload="none" src={`/api/media/${item.id}`} style={{ width: "100%" }} />}<form action={deleteMediaAction}><input type="hidden" name="id" value={item.id} /><button className="btn btn-danger btn-block" type="submit">حذف</button></form></div>)}</div>}</div></>}

      {tab === "timeline" && <><div className="panel"><div className="panel-head"><h2>إضافة محطة في الخط الزمني</h2></div><form action={addTimelineAction}><input type="hidden" name="memorialId" value={id} /><div className="form-grid"><Field label="العنوان"><input className="input" name="title" required maxLength={180} /></Field><Field label="التاريخ"><input className="input" name="eventDate" type="date" /></Field><Field label="أو وصف العام"><input className="input" name="yearLabel" maxLength={30} placeholder="1980 أو صيف 1995" /></Field><Field label="الترتيب"><input className="input" name="sortOrder" type="number" defaultValue={0} /></Field></div><Field label="التفاصيل"><textarea className="textarea" name="description" maxLength={1800} /></Field><button className="btn btn-primary" type="submit">إضافة المحطة</button></form></div>
        <div className="panel"><div className="panel-head"><h2>محطات الحياة</h2></div>{timeline.length === 0 ? <p className="muted">أضف الميلاد أو التعليم أو الزواج أو عملًا محبوبًا أو أي محطة مهمة.</p> : timeline.map((item) => <div className="post-card" key={item.id} style={{ marginBottom: 10 }}><strong>{item.title}</strong><p className="muted small">{item.yearLabel || item.eventDate}</p><p>{item.description}</p><form action={deleteTimelineAction}><input type="hidden" name="id" value={item.id} /><button className="btn btn-danger" type="submit">حذف</button></form></div>)}</div></>}

      {tab === "charities" && <><div className="panel"><div className="panel-head"><h2>توثيق عمل خيري</h2></div><p className="muted small">التوثيق هنا لا يعني جمع تبرعات. لا تضف إلا عملًا تم فعلًا، مع جهة حقيقية ورابط يمكن التحقق منه.</p><form action={addCharityAction}><input type="hidden" name="memorialId" value={id} /><div className="form-grid"><Field label="عنوان العمل"><input className="input" name="title" required /></Field><Field label="الجهة المنفذة"><input className="input" name="organization" required /></Field></div><Field label="الوصف"><textarea className="textarea" name="description" maxLength={1800} /></Field><Field label="رابط التوثيق" hint="HTTPS فقط"><input className="input" name="externalUrl" type="url" dir="ltr" placeholder="https://" /></Field><button className="btn btn-primary" type="submit">إضافة العمل</button></form></div>
        <div className="panel"><div className="panel-head"><h2>الأعمال المضافة</h2></div>{charityItems.length === 0 ? <p className="muted">لا توجد أعمال خيرية موثقة بعد.</p> : charityItems.map((item) => <div className="post-card" key={item.id} style={{ marginBottom: 10 }}><strong>{item.title}</strong><p className="muted small">{item.organization} · {item.verified ? "موثق من الإدارة" : "بانتظار التحقق"}</p><p>{item.description}</p>{item.externalUrl && <a className="text-link" href={item.externalUrl} target="_blank" rel="noopener noreferrer">مصدر التوثيق</a>}</div>)}</div></>}

      {tab === "moderation" && <div className="panel"><div className="panel-head"><h2>صندوق المساهمات</h2><span className="muted small">آخر 100 مساهمة</span></div>{contributionItems.length === 0 ? <p className="muted">لا توجد رسائل أو ذكريات بعد.</p> : contributionItems.map((post) => <article className="post-card" key={post.id} style={{ marginBottom: 12 }}><p>{post.content}</p><div className="post-meta"><span>{post.authorName} · {post.kind === "prayer" ? "دعاء" : post.kind === "memory" ? "ذكرى" : "تعزية"}</span><Badge tone={post.status === "approved" ? "success" : post.status === "rejected" ? "danger" : "warning"}>{post.status === "approved" ? "ظاهر" : post.status === "rejected" ? "مرفوض" : "بانتظار المراجعة"}</Badge></div><div className="admin-actions" style={{ marginTop: 10 }}><form action={moderatePostAction}><input type="hidden" name="id" value={post.id} /><input type="hidden" name="status" value="approved" /><button className="btn btn-primary" type="submit">موافقة</button></form><form action={moderatePostAction}><input type="hidden" name="id" value={post.id} /><input type="hidden" name="status" value="rejected" /><button className="btn btn-danger" type="submit">رفض</button></form>{post.status !== "pending" && <form action={moderatePostAction}><input type="hidden" name="id" value={post.id} /><input type="hidden" name="status" value="pending" /><button className="btn btn-quiet" type="submit">إعادة للمراجعة</button></form>}</div></article>)}</div>}

      {tab === "share" && <div className="form-grid"><div className="panel"><h2>رابط المشاركة</h2><p className="muted small">يمكن تغيير الرابط لاحقًا، وسيحتفظ رمز QR الثابت بعمله.</p><div className="input" dir="ltr" style={{ overflowWrap: "anywhere" }}>{pageUrl}</div><div className="row-actions" style={{ marginTop: 14 }}><CopyButton value={pageUrl} /><Link className="btn btn-quiet" href={`/m/${memorial.slug}`} target="_blank">فتح الصفحة</Link></div><hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "24px 0" }} /><h2>تصدير ونسخ احتياطي</h2><p className="muted small">تنزيل نسخة JSON كاملة من البيانات المعتمدة، أو طباعة الصفحة لحفظها PDF.</p><div className="row-actions"><form action={backupAction}><input type="hidden" name="memorialId" value={id} /><button className="btn btn-quiet" type="submit">تنزيل نسخة JSON</button></form><Link className="btn btn-quiet" href={`/m/${memorial.slug}?print=1`} target="_blank">طباعة / PDF</Link></div></div>
        <div className="panel qr-card"><h2>بطاقة QR التذكارية</h2><p>الرمز ثابت حتى عند تغيير الرابط.</p><img src={qrData} alt={`QR ثابت لصفحة ${memorial.fullName}`} /><div className="row-actions" style={{ justifyContent: "center" }}><a className="btn btn-primary" href={qrData} download={`seeratna-${memorial.slug}-qr.png`}>تنزيل PNG</a><Link className="btn btn-quiet" href={`/dashboard/memorials/${id}/card`} target="_blank">بطاقة للطباعة</Link></div></div></div>}
    </>
  );
}