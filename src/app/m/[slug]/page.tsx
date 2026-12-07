import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BookOpenText, CalendarDays, Flag, Heart, Images, MessageCircle, QrCode, Share2, Sparkles } from "lucide-react";
import QRCode from "qrcode";
import { db } from "@/db";
import { charities, media, memorialRedirects, memorials, posts, timelineEvents } from "@/db/schema";
import { canManageMemorial, canViewMemorial } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { absoluteUrl, formatDate, yearOf } from "@/lib/utils";
import { ActionForm, Honeypot, SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";
import { submitContributionAction } from "@/app/m/actions";
import { AutoPrint, ShareButton } from "@/app/m/client";
import { SiteFooter } from "@/components/site-header";
import { Logo, ThemeToggle } from "@/components/theme-toggle";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [memorial] = await db.select().from(memorials).where(eq(memorials.slug, slug)).limit(1);
  if (!memorial || memorial.status !== "published") return { title: "صفحة تذكارية", robots: { index: false, follow: false } };
  const indexable = memorial.visibility === "public" && !memorial.noIndex;
  return {
    title: `ذكرى ${memorial.fullName}`,
    description: memorial.epitaph || `صفحة تذكارية تحفظ سيرة ${memorial.fullName} وذكرياته.`,
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { title: `ذكرى ${memorial.fullName}`, description: memorial.epitaph || "سيرة وذكريات وأدعية", type: "profile", images: indexable && memorial.portraitUrl ? [{ url: memorial.portraitUrl, alt: memorial.fullName }] : [] },
  };
}

function SectionHeading({ index, title, label }: { index: string; title: string; label: string }) {
  return <div className="memorial-section-heading"><span className="eyebrow">{index} · {label}</span><h2>{title}</h2></div>;
}

export default async function MemorialPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ print?: string }> }) {
  const { slug } = await params;
  const { print } = await searchParams;
  let [memorial] = await db.select().from(memorials).where(eq(memorials.slug, slug)).limit(1);
  if (!memorial) {
    const [old] = await db.select().from(memorialRedirects).where(eq(memorialRedirects.oldSlug, slug)).limit(1);
    if (!old) notFound();
    const [current] = await db.select({ slug: memorials.slug }).from(memorials).where(eq(memorials.id, old.memorialId)).limit(1);
    if (!current) notFound();
    redirect(`/m/${current.slug}`);
  }
  const user = await getCurrentUser();
  if (!(await canViewMemorial(memorial, user?.id))) notFound();
  const isManager = user ? memorial.ownerId === user.id || (await canManageMemorial(user.id, memorial.id)) : false;
  const [approvedPosts, gallery, timeline, charityItems] = await Promise.all([
    db.select().from(posts).where(and(eq(posts.memorialId, memorial.id), eq(posts.status, "approved"))).orderBy(desc(posts.createdAt)).limit(100),
    db.select().from(media).where(and(eq(media.memorialId, memorial.id), eq(media.status, "approved"))).orderBy(desc(media.createdAt)).limit(60),
    db.select().from(timelineEvents).where(eq(timelineEvents.memorialId, memorial.id)).orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.eventDate)),
    db.select().from(charities).where(and(eq(charities.memorialId, memorial.id), eq(charities.verified, true))).orderBy(desc(charities.createdAt)),
  ]);
  const usedUrls = new Set([memorial.portraitUrl, memorial.coverUrl].filter(Boolean));
  const images = gallery.filter((item) => item.kind === "image" && !usedUrls.has(`/api/media/${item.id}`));
  const audioMap = new Map(gallery.filter((item) => item.kind === "audio").map((item) => [item.id, item]));
  const prayers = approvedPosts.filter((post) => post.kind === "prayer");
  const memories = approvedPosts.filter((post) => post.kind !== "prayer");
  const pageUrl = absoluteUrl(`/m/${memorial.slug}`);
  const qrData = await QRCode.toDataURL(absoluteUrl(`/q/${memorial.id}`), { width: 420, margin: 2, errorCorrectionLevel: "H", color: { dark: "#39483B", light: "#ffffff" } });
  const years = [yearOf(memorial.birthDate), yearOf(memorial.deathDate)].filter(Boolean).join(" — ");
  const heroImage = memorial.portraitUrl || memorial.coverUrl;
  return <div className={`memorial-page memorial-theme-${memorial.theme}`}>
    {print === "1" && <AutoPrint />}
    <header className="site-header no-print"><div className="container header-inner"><Logo /><div className="header-actions"><ThemeToggle />{isManager && <Link className="btn btn-quiet btn-sm" href={`/dashboard/memorials/${memorial.id}`}>إدارة الصفحة</Link>}</div></div></header>
    <main>
      <section className="memorial-hero">
        <div className="memorial-visual">
          {heroImage ? <img src={heroImage} alt={memorial.fullName} /> : <div className="memorial-visual-empty">{memorial.fullName.charAt(0)}</div>}
          {memorial.coverUrl && memorial.portraitUrl && <div className="memorial-portrait-inset"><img src={memorial.coverUrl} alt="" /></div>}
          <div className="memorial-visual-caption"><span>سيرة وذكرى</span><span>{years}</span></div>
        </div>
        <div className="memorial-heading"><div className="memorial-heading-inner">
          <span className="eyebrow">في الذكرى والحب</span>
          <h1 className="memorial-name">{memorial.fullName}</h1>
          <div className="memorial-dates"><span><CalendarDays size={13} /> {years || "تواريخ الحياة محفوظة لدى الأسرة"}</span>{memorial.birthPlace && <span>{memorial.birthPlace}</span>}</div>
          {memorial.epitaph && <p className="memorial-epitaph">{memorial.epitaph}</p>}
          <div className="memorial-share no-print"><CopyButton value={pageUrl} /><ShareButton title={`ذكرى ${memorial.fullName}`} url={pageUrl} /><a className="btn btn-quiet" href={`https://wa.me/?text=${encodeURIComponent(`ذكرى ${memorial.fullName} — ${pageUrl}`)}`} target="_blank" rel="noopener noreferrer">واتساب</a></div>
          <div className="memorial-index"><span>صفحة مستقلة</span><span>/{memorial.slug}</span><span>{approvedPosts.length ? `${approvedPosts.length} مشاركة معتمدة` : "بداية الأرشيف"}</span></div>
        </div></div>
      </section>

      <div className="container memorial-body"><div className="editorial-grid">
        <div className="memorial-main">
          {(memorial.biography || memorial.legacy) && <Reveal><section className="memorial-section memorial-section-split"><SectionHeading index="٠١" label="السيرة" title="حكاية حياة" /><div>{memorial.biography && <><span className="story-label">نبذة شخصية</span><div className="memorial-story">{memorial.biography}</div></>}{memorial.legacy && <><span className="story-label">الأثر الطيب</span><div className="memorial-story">{memorial.legacy}</div></>}</div></section></Reveal>}
          {timeline.length > 0 && <Reveal><section className="memorial-section memorial-section-split"><SectionHeading index="٠٢" label="الزمن" title="محطات باقية" /><div className="timeline">{timeline.map((item) => <article className="timeline-item" key={item.id}><time>{item.yearLabel || formatDate(item.eventDate)}</time><div><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}</div></article>)}</div></section></Reveal>}
          {images.length > 0 && <Reveal><section className="memorial-section"><SectionHeading index="٠٣" label="الألبوم" title="من ألبوم الأسرة" /><div className="gallery-grid">{images.map((item) => <figure className="gallery-figure" key={item.id}><img src={`/api/media/${item.id}`} alt="" loading="lazy" /></figure>)}</div></section></Reveal>}
          {memories.length > 0 && <Reveal><section className="memorial-section"><SectionHeading index="٠٤" label="الذاكرة المشتركة" title="ذكريات ورسائل" /><div className="post-list">{memories.map((post) => <article className="post-card" key={post.id}><p>{post.content}</p>{post.audioMediaId && audioMap.has(post.audioMediaId) && <audio controls preload="none" src={`/api/media/${post.audioMediaId}`} style={{ width: "100%", marginBottom: 14 }} />}<div className="post-meta"><span>{post.authorName}</span><span>{post.kind === "memory" ? "ذكرى" : "تعزية"}</span></div></article>)}</div></section></Reveal>}
          {prayers.length > 0 && <Reveal><section className="memorial-section prayers-list"><SectionHeading index="٠٥" label="الدعاء" title="كلمات طيبة" /><div className="post-list">{prayers.map((post) => <article className="post-card" key={post.id}><p>{post.content}</p><div className="post-meta"><span>{post.authorName}</span><span>دعاء</span></div></article>)}</div></section></Reveal>}
          {charityItems.length > 0 && <Reveal><section className="memorial-section"><SectionHeading index="٠٦" label="أثر ممتد" title="خيرٌ جرى باسمه" /><div className="post-list">{charityItems.map((item) => <article className="post-card" key={item.id}><h3>{item.title}</h3><p className="muted small">{item.organization} · موثق</p><p>{item.description}</p>{item.externalUrl && <a className="text-link" href={item.externalUrl} target="_blank" rel="noopener noreferrer">مصدر التوثيق <ArrowLeft size={13} /></a>}</article>)}</div></section></Reveal>}
        </div>
        <aside className="memorial-sidebar no-print">
          <section className="memorial-section"><h2>شارك بطيبة</h2><p className="muted small">اختر دعاءً أو ذكرى أو رسالة تعزية. تصل مشاركتك إلى الأسرة أولًا.</p>
            <ActionForm action={submitContributionAction} className="contribution-form">
              <Honeypot /><input type="hidden" name="slug" value={memorial.slug} />
              <Field label="نوع المشاركة"><select className="select" name="kind"><option value="prayer">دعاء</option><option value="memory">ذكرى أو موقف</option><option value="condolence">رسالة تعزية</option></select></Field>
              <Field label="اسمك"><input className="input" name="authorName" required minLength={2} maxLength={80} /></Field>
              <Field label="بريدك (اختياري)" hint="لن يظهر للعائلة."><input className="input" name="authorEmail" type="email" dir="ltr" /></Field>
              <Field label="الكلمات"><textarea className="textarea" name="content" required minLength={3} maxLength={4000} placeholder="اكتب من القلب…" /></Field>
              <Field label="تسجيل صوتي للذكرى (اختياري)" hint="حتى 12 ميجابايت، ولا يُنشر إلا بعد موافقة الأسرة."><input className="input" name="audio" type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4" /></Field>
              <label className="checkbox-row"><input type="checkbox" required name="consent" /><span>أقر بأن المحتوى مناسب وأن لدي حق مشاركة الصوت أو الصور إن وجدت.</span></label>
              <SubmitButton pending="جارٍ الإرسال…">إرسال إلى الأسرة</SubmitButton>
            </ActionForm>
          </section>
          <section className="memorial-section qr-card"><span className="eyebrow">رمز الذكرى</span><div className="qr-frame"><img src={qrData} alt="QR الصفحة" /></div><p>اطبع الرمز وشاركه؛ سيبقى ثابتًا حتى لو تغير رابط الصفحة.</p><a className="btn btn-quiet btn-sm" href={qrData} download={`seeratna-${memorial.slug}.png`}><QrCode size={14} />تنزيل الرمز</a></section>
          <section className="memorial-section"><span className="eyebrow">أمانة وخصوصية</span><p className="muted small">هذه الصفحة يديرها الأسرة الفقيد. للإبلاغ عن انتحال أو محتوى غير مصرح به أو طلب إزالته:</p><Link className="text-link" href={`/m/${memorial.slug}/report`}><Flag size={13} /> تقديم بلاغ أو طلب إزالة</Link></section>
        </aside>
      </div></div>
    </main>
    <SiteFooter />
  </div>;
}
