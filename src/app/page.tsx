import Link from "next/link";
import { ArrowLeft, Archive, AudioLines, BookOpenText, Check, Heart, Images, LockKeyhole, QrCode, Users } from "lucide-react";
import { PageShell } from "@/components/site-header";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { SectionTitle } from "@/components/ui";

const features = [
  { icon: BookOpenText, title: "سيرة تُروى لا مجرد نعي", text: "الاسم والصورة والتواريخ والبدايات والمحطات والأثر الطيب، في صفحة تحريرية تتغير مساحتها بحسب الحكاية." },
  { icon: Heart, title: "دعاء يصل بلا ضجيج", text: "يترك الأسرة والأصدقاء دعاءً أو ذكرى أو رسالة. تصل المساهمة إلى الأسرة أولًا، ولا تظهر إلا بموافقتها." },
  { icon: Images, title: "أرشيف العائلة المصور", text: "صور ومحطات وذكريات متفرقة تعود إلى مكان واحد، بدل أن تضيع بين المحادثات والألبومات القديمة." },
  { icon: Users, title: "إدارة مشتركة ومحترمة", text: "صفحة عائلية تربط أكثر من فقيد، وصلاحيات واضحة لكل فرد دون مشاركة كلمة مرور أو فقدان الملكية." },
  { icon: QrCode, title: "رمز ثابت وبطاقة للطباعة", text: "QR مستقل عن اسم الرابط، يعمل بعد تعديل الصفحة أو تغيير تصميمها، مع بطاقة تذكارية قابلة للطباعة." },
  { icon: LockKeyhole, title: "خصوصية وتصدير", text: "خاصة أو برابط فقط أو عامة باختياركم، مع نسخ احتياطية وتصدير البيانات وطباعة السيرة كملف PDF." },
];

export default function HomePage() {
  return <PageShell>
    <section className="hero">
      <div className="container">
        <Reveal><div className="hero-topline"><span>أرشيف عائلي رقمي · مصر والعالم العربي</span><span>العدد الأول — الذكرى</span></div></Reveal>
        <div className="hero-grid">
          <Reveal>
            <span className="eyebrow">حين تهدأ الأصوات، تبقى الحكاية</span>
            <h1>للسِيَر التي<br />لا نريد لها<br /><span className="title-accent">أن تغيب.</span></h1>
            <p className="hero-copy">سيرتنا مساحة عربية تحفظ اسم من رحل، وصورته، وذكريات أسرته، وأدعيتهم. ليست صفحة عزاء تنتهي بعد أيام؛ بل أرشيف عائلي هادئ يكبر معكم وتحفظه الأجيال.</p>
            <div className="hero-actions"><Link className="btn btn-primary btn-lg" href="/auth/register">ابدأ صفحة تذكارية<ArrowLeft size={17} /></Link><Link className="btn btn-quiet btn-lg" href="/archive">اكتشف فكرة الأرشيف</Link></div>
            <div className="trust-line"><span><Check size={13} />الدعاء دائمًا مجاني</span><span><Check size={13} />دون إعلانات</span><span><Check size={13} />خصوصية افتراضية</span></div>
          </Reveal>
          <Reveal delay={.12} className="hero-visual">
            <div className="hero-image-frame"><img src="/images/hero-archive.jpg" alt="ألبوم أرشيف عائلي وأوراق محفوظة وضوء هادئ" fetchPriority="high" /></div>
            <div className="hero-caption"><span>٠١</span><span>الأرشيف ليس صورًا فقط؛ إنه التفاصيل الصغيرة التي تجعل الإنسان قريبًا.</span></div>
            <div className="hero-seal" aria-hidden="true">سيرة<br />وذكرى<br />ودعاء</div>
          </Reveal>
        </div>
      </div>
    </section>

    <section className="editorial-statement">
      <div className="container editorial-grid">
        <Reveal className="statement-number">افتتاحية</Reveal>
        <Reveal delay={.08}><p className="statement-text">«لا نحفظ الموتى في صفحاتنا،<br />بل نحفظ <em>الحياة التي عاشوها</em><br />في ذاكرة من بعدهم.»</p></Reveal>
        <Reveal delay={.16} className="statement-aside">صُممت سيرتنا حول فكرة واحدة: أن تبقى السيرة قريبة، واضحة، وخاصة، دون أن تتحول الذكرى إلى مناسبة لاستعراض الحزن.</Reveal>
      </div>
    </section>

    <section className="section">
      <div className="container">
        <Reveal><SectionTitle eyebrow="ما الذي نحفظه؟" title="أرشيف متكامل، بتفاصيل إنسانية" text="كل جزء يخدم معنى واضحًا. لا عدادات تنافسية، ولا شارات، ولا إعلانات داخل صفحة المتوفى." /></Reveal>
        <Stagger className="feature-index">
          {features.map((feature, index) => <StaggerItem key={feature.title}><article className="feature-row"><span className="feature-index-number">0{index + 1}</span><span className="feature-icon"><feature.icon size={18} strokeWidth={1.4} /></span><h3>{feature.title}</h3><p>{feature.text}</p><ArrowLeft className="feature-arrow" size={18} strokeWidth={1.2} /></article></StaggerItem>)}
        </Stagger>
      </div>
    </section>

    <section className="section story-section">
      <div className="container story-grid">
        <Reveal className="story-copy"><span className="eyebrow">من الصفحة إلى الأرشيف</span><h2>ابدأ بصفحة واحدة.<br />ثم اجمع الحكاية كاملة.</h2><p>يمكنك إنشاء الصفحة اليوم والعودة إليها بعد شهر أو عام. أضف موقفًا تذكرته أسرتك، أو صورة ظهرت في ألبوم قديم، أو تسجيلًا صوتيًا بموافقتها.</p><Link className="btn btn-light" href="/auth/register">أنشئ أرشيفك<ArrowLeft size={16} /></Link></Reveal>
        <Reveal delay={.12} className="story-list">
          <article className="story-item"><span>٠١</span><div><h3>اكتب السيرة على مهل</h3><p>ليست مسابقة سرعة. احفظ مسودة وارجع إليها، ولا تنشر قبل أن تكون الأسرة جاهزة.</p></div></article>
          <article className="story-item"><span>٠٢</span><div><h3>شارك الرابط أو الرمز</h3><p>يدعو الأسرة والأصدقاء إلى الدعاء والذكريات دون إنشاء حساب للزائر.</p></div></article>
          <article className="story-item"><span>٠٣</span><div><h3>راجع المساهمات ثم انقل الأمانة</h3><p>لكل مساهمة حالة واضحة، ويمكن نقل ملكية الصفحة إلى فرد آخر من الأسرة عند الحاجة.</p></div></article>
        </Reveal>
      </div>
    </section>

    <section className="section">
      <div className="container">
        <Reveal><SectionTitle eyebrow="ثلاث خطوات" title="بداية بسيطة، دون تفاصيل تُرهق الأسرة" /></Reveal>
        <Reveal className="process-list">
          <article className="process-item"><h3>الاسم أولًا</h3><p>اكتب الاسم والتواريخ وصورة واحدة إن كانت متاحة ومصرحًا بها. يمكنك تخطي الباقي الآن.</p></article>
          <article className="process-item"><h3>الشكل والخصوصية</h3><p>اختر تكوينًا هادئًا ومعاينة حقيقية، ثم اجعل الصفحة خاصة أو برابط فقط أو عامة.</p></article>
          <article className="process-item"><h3>النشر والمشاركة</h3><p>احصل على رابط وQR ثابت، واستقبل الدعاء والذكريات في صندوق مراجعة تملكه الأسرة.</p></article>
        </Reveal>
      </div>
    </section>

    <section className="privacy-quote"><div className="container"><Reveal><blockquote>«الدعاء ليس سلعة،<br />والذكرى ليست بيانات للبيع.»</blockquote><p>مبدأ سيرتنا في تصميم كل صفحة وكل باقة</p></Reveal></div></section>

    <section className="cta-band"><div className="container cta-inner"><div><h2>امنح الحكاية مكانًا يليق بها.</h2><p>الصفحة الأساسية مجانية. يمكنك إبقاءها خاصة حتى تشعروا أنها جاهزة.</p></div><div className="hero-actions"><Link className="btn btn-primary btn-lg" href="/auth/register">ابدأ الآن</Link><Link className="btn btn-quiet btn-lg" href="/pricing">اطّلع على الباقات</Link></div></div></section>
  </PageShell>;
}
