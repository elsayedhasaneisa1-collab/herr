import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Archive, BookOpenText, Download, LockKeyhole, Mic2, Users } from "lucide-react";
import { PageShell } from "@/components/site-header";
import { Reveal } from "@/components/motion";

export const metadata: Metadata = { title: "فكرة الأرشيف" };

const ideas = [
  [BookOpenText, "السيرة", "سرد تحريري فسيح يتنفس مع النص العربي. ليست حقولًا جامدة، بل بداية ومحطات وأثر طيب."],
  [Archive, "الأرشيف", "كل صفحة فرد مستقلة، ويمكن ربطها بأرشيف الأسرة واحد يجمع الأجيال دون خلط المحتوى."],
  [Mic2, "الصوت", "تسجيلات الذكريات بموافقة الأسرة وبإقرار من صاحب الرفع، وتخضع للمراجعة قبل النشر."],
  [Users, "الذاكرة المشتركة", "يدعو الأسرة الأقارب للمشاركة والإدارة بصلاحيات، وتبقى الموافقة النهائية لصاحب الصفحة أو المحرر."],
  [LockKeyhole, "الخصوصية", "افتراضيًا لا تظهر الصفحات لمحركات البحث. الأسرة تقرر متى تصبح الصفحة عامة أو خاصة."],
  [Download, "الاستمرارية", "تصدير البيانات ونسخ JSON وطباعة PDF. لا نجعل منصتنا الأرشيف الوحيد الذي تعتمد عليه الأسرة."],
];

export default function ArchivePage() {
  return <PageShell>
    <section className="hero"><div className="container"><Reveal><span className="eyebrow">فكرة سيرتنا</span><h1 style={{ fontSize: "clamp(3.3rem,7.5vw,6.7rem)" }}>ذاكرة الأسرة،<br />بتكوينٍ يليق <span className="title-accent">بالحكاية.</span></h1><p className="hero-copy">نستعير لغة المجلات الثقافية ودفاتر الأرشيف، لنمنح السيرة العربية مساحة معاصرة هادئة. لا ضجيج، ولا بطاقات متكررة، ولا مؤثرات تحتل مكان المعنى.</p></Reveal></div></section>
    <section className="section section-line"><div className="container"><Reveal><div className="process-list">{ideas.map(([Icon, title, text], index) => { const IconComponent = Icon as typeof Archive; return <article className="process-item" key={title as string}><IconComponent size={21} strokeWidth={1.3} style={{ color: "var(--earth)" }} /><h3>{title as string}</h3><p>{text as string}</p>{index === ideas.length - 1 && <Link className="text-link" href="/auth/register">ابدأ الأرشيف <ArrowLeft size={14} /></Link>}</article>; })}</div></Reveal></div></section>
    <section className="editorial-statement"><div className="container editorial-grid"><span className="statement-number">مبدأنا</span><p className="statement-text">لا نبيع الوصول إلى الدعاء.<br />ولا نأخذ الأسرة رهينة<br /><em>لاستعادة ذكرياتها.</em></p><p className="statement-aside">يمكنك البدء مجانًا وتصدير بياناتك. الباقات المدفوعة تمنح مساحة وتخصيصًا وإدارة عائلية أوسع، لا حقًا إنسانيًا في الذكرى.</p></div></section>
  </PageShell>;
}
