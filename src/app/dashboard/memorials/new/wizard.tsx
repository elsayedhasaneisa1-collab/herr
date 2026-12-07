"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Save } from "lucide-react";
import { toast } from "sonner";
import { SubmitButton } from "@/components/forms";
import { Field } from "@/components/ui";
import { createMemorialAction } from "@/app/dashboard/memorial-actions";
import type { ActionState } from "@/app/auth/actions";

const steps = ["المعلومات", "الصورة والغلاف", "السيرة", "أول ذكرى", "التكوين", "الخصوصية", "المعاينة"];
const themes = [
  ["oasis", "الواحة", "#dfe3d8", "#f7f4ed"],
  ["clay", "الطين", "#e4d5c6", "#f0e8de"],
  ["night", "السكينة", "#30372f", "#1c211d"],
  ["paper", "الورق", "#e7dfcd", "#f5f0e4"],
];
const STORAGE_KEY = "seeratna:new-memorial:v2";
type Preview = { name: string; epitaph: string; biography: string; legacy: string; theme: string; portrait: string; cover: string; memory: string };
const emptyPreview: Preview = { name: "اسم الفقيد", epitaph: "كلمات قليلة تبقى قريبة من القلب.", biography: "", legacy: "", theme: "oasis", portrait: "", cover: "", memory: "" };

export function MemorialWizard() {
  const router = useRouter();
  const [state, formAction] = useActionState(createMemorialAction, {} as ActionState);
  const [step, setStep] = useState(0);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [preview, setPreview] = useState<Preview>(emptyPreview);
  const formRef = useRef<HTMLFormElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveLocal = useCallback(() => {
    if (!formRef.current) return;
    const data = new FormData(formRef.current);
    const values: Record<string, string> = {};
    for (const [key, value] of data.entries()) {
      if (typeof value === "string" && key !== "publish") values[key] = value;
    }
    if (data.get("publish") === "on") values.publish = "on";
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
    setSavedAt(new Intl.DateTimeFormat("ar-EG", { hour: "2-digit", minute: "2-digit" }).format(new Date()));
  }, []);

  const updatePreview = useCallback(() => {
    if (!formRef.current) return;
    const data = new FormData(formRef.current);
    const portrait = data.get("portrait");
    const cover = data.get("cover");
    setPreview((current) => ({
      name: String(data.get("fullName") || emptyPreview.name),
      epitaph: String(data.get("epitaph") || emptyPreview.epitaph),
      biography: String(data.get("biography") || ""),
      legacy: String(data.get("legacy") || ""),
      theme: String(data.get("theme") || "oasis"),
      memory: String(data.get("memoryDescription") || ""),
      portrait: portrait instanceof File && portrait.size ? URL.createObjectURL(portrait) : current.portrait,
      cover: cover instanceof File && cover.size ? URL.createObjectURL(cover) : current.cover,
    }));
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved || !formRef.current) return;
    try {
      const values = JSON.parse(saved) as Record<string, string>;
      for (const [key, value] of Object.entries(values)) {
        const controls = formRef.current.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[name="${CSS.escape(key)}"]`);
        controls.forEach((control) => {
          if (control instanceof HTMLInputElement && control.type === "checkbox") control.checked = value === "on";
          else if (control instanceof HTMLInputElement && control.type === "radio") control.checked = control.value === value;
          else if (!(control instanceof HTMLInputElement && control.type === "file")) control.value = value;
        });
      }
      setRestored(true);
      setSavedAt("مسودة محفوظة");
      setTimeout(updatePreview, 0);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [updatePreview]);

  useEffect(() => {
    if (state.redirectTo) {
      localStorage.removeItem(STORAGE_KEY);
      toast.success(state.success || "تم إنشاء الصفحة.");
      router.push(state.redirectTo);
    }
  }, [state, router]);

  function handleChange() {
    updatePreview();
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(saveLocal, 450);
  }

  function validateCurrent() {
    const section = formRef.current?.querySelector(`[data-step="${step}"]`);
    const controls = section?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select");
    for (const control of controls ?? []) {
      if (control.type === "file" && control.dataset.optional === "true") continue;
      if (!control.reportValidity()) return false;
    }
    return true;
  }

  function next() {
    if (!validateCurrent()) return;
    setStep((value) => Math.min(steps.length - 1, value + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function previous() {
    setStep((value) => Math.max(0, value - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <form ref={formRef} action={formAction} onChange={handleChange} onInput={handleChange} className="wizard-grid">
    <div className="wizard-card">
      <div className="wizard-topline"><span>خطوة {step + 1} من {steps.length} · {steps[step]}</span><span className="autosave-status"><Save size={12} />{savedAt ? `حُفظت المسودة ${savedAt}` : "تُحفظ المسودة على هذا الجهاز تلقائيًا"}</span></div>
      <div className="wizard-progress" aria-label={`الخطوة ${step + 1} من ${steps.length}`}>{steps.map((label, index) => <span className={index <= step ? "active" : ""} title={label} key={label} />)}</div>
      {restored && <div className="notice">استعدنا مسودة نصية محفوظة على هذا الجهاز. الصور لا تُحفظ تلقائيًا، فأعد اختيارها إن كنت أضفتها.</div>}

      <section className="wizard-step" data-step="0" hidden={step !== 0}>
        <h2>لنبدأ بالاسم</h2><p>هذه البيانات هي قلب الصفحة. يمكنك تعديلها أو إكمال الناقص لاحقًا.</p>
        <Field label="الاسم الكامل"><input className="input" name="fullName" required minLength={3} maxLength={140} placeholder="مثال: أحمد محمد عبد الله" /></Field>
        <div className="form-grid"><Field label="تاريخ الميلاد"><input className="input" name="birthDate" type="date" /></Field><Field label="تاريخ الوفاة"><input className="input" name="deathDate" type="date" /></Field></div>
        <Field label="عبارة قصيرة" hint="تظهر أسفل الاسم، ويمكن أن تكون دعاءً أو وصفًا بسيطًا."><input className="input" name="epitaph" maxLength={280} placeholder="رحمه الله، وترك فينا أثرًا طيبًا" /></Field>
        <Field label="الرابط المخصص" hint="اتركه فارغًا ليُنشأ من الاسم، ويمكن تغييره لاحقًا دون كسر QR."><input className="input" name="slug" maxLength={90} dir="ltr" placeholder="ahmed-mohamed" /></Field>
      </section>

      <section className="wizard-step" data-step="1" hidden={step !== 1}>
        <h2>حضور الصورة</h2><p>اختر صورة واضحة ومصرحًا بها. نضغط الصور ونزيل بياناتها الوصفية، ولا نحفظ الملف ضمن المسودة المحلية.</p>
        <Field label="صورة الفقيد" hint="JPG أو PNG أو WebP، حتى 8 ميجابايت."><input className="input" name="portrait" type="file" accept="image/jpeg,image/png,image/webp" data-optional="true" /></Field>
        <Field label="صورة الغلاف" hint="اختيارية. صورة مكان أو تفصيل هادئ يعمل أفضل من صورة مزدحمة."><input className="input" name="cover" type="file" accept="image/jpeg,image/png,image/webp" data-optional="true" /></Field>
        <div className="notice"><ImagePlus size={16} style={{ verticalAlign: "middle", marginLeft: 8 }} />يمكنك تخطي الصورة الآن وإضافتها من إدارة الصفحة.</div>
      </section>

      <section className="wizard-step" data-step="2" hidden={step !== 2}>
        <h2>احكِ سيرته</h2><p>لا يلزم أن تكون السيرة طويلة؛ التفاصيل الصغيرة الصادقة هي التي تحفظ الإنسان.</p>
        <Field label="نبذة عن حياته"><textarea className="textarea" name="biography" maxLength={12000} placeholder="أين نشأ؟ ماذا أحب؟ ما الذي كان يميز أيامه؟" /></Field>
        <Field label="سيرته الطيبة وأثره"><textarea className="textarea" name="legacy" maxLength={8000} placeholder="مواقف طيبة، عمل تطوعي، أو أثر تركه فيمن حوله…" /></Field>
        <div className="form-grid"><Field label="مكان الميلاد"><input className="input" name="birthPlace" maxLength={120} /></Field><Field label="مكان الوفاة"><input className="input" name="deathPlace" maxLength={120} /></Field></div>
      </section>

      <section className="wizard-step" data-step="3" hidden={step !== 3}>
        <h2>أول ذكرى</h2><p>أضف محطة واحدة إن أحببت. ستظهر في الخط الزمني، ويمكن إضافة محطات وذكريات أخرى بعد الحفظ.</p>
        <Field label="عنوان الذكرى"><input className="input" name="memoryTitle" maxLength={180} placeholder="يوم انتقلنا إلى البيت الجديد" /></Field>
        <div className="form-grid"><Field label="التاريخ"><input className="input" name="memoryDate" type="date" /></Field><Field label="أو وصف العام"><input className="input" name="memoryYear" maxLength={30} placeholder="1995" /></Field></div>
        <Field label="الحكاية"><textarea className="textarea" name="memoryDescription" maxLength={1800} placeholder="ما الذي حدث؟ وما الذي يجعله باقيًا في الذاكرة؟" /></Field>
      </section>

      <section className="wizard-step" data-step="4" hidden={step !== 4}>
        <h2>التكوين البصري</h2><p>أربع درجات هادئة، وتكوين تحريري واحد. يمكنك تغيير الاختيار لاحقًا دون تغيير الرابط أو QR.</p>
        <fieldset className="field"><span className="field-label">درجة الصفحة</span><div className="theme-options">{themes.map(([value, label, accent, bg]) => <label className={`theme-option ${preview.theme === value ? "selected" : ""}`} key={value}><input className="sr-only" type="radio" name="theme" value={value} defaultChecked={value === "oasis"} /><span className="theme-swatch" style={{ backgroundColor: bg, borderTop: `8px solid ${accent}` }} />{label}</label>)}</div></fieldset>
      </section>

      <section className="wizard-step" data-step="5" hidden={step !== 5}>
        <h2>من يرى الصفحة؟</h2><p>الافتراضي آمن: كل من لديه الرابط فقط، مع منع الفهرسة. الأسرة وحدها تقرر متى توسّع الظهور.</p>
        <Field label="مستوى الظهور"><select className="select" name="visibility" defaultValue="unlisted"><option value="unlisted">كل من لديه الرابط — لا تظهر لمحركات البحث</option><option value="private">الأسرة والمديرون فقط</option><option value="public">عامة — يمكن فهرستها في البحث</option></select></Field>
        <label className="checkbox-row"><input type="checkbox" name="allowPrayers" defaultChecked /><span>السماح بإرسال الدعاء بعد المراجعة</span></label>
        <label className="checkbox-row"><input type="checkbox" name="allowMemories" defaultChecked /><span>السماح للعائلة بإضافة الذكريات والمواقف</span></label>
        <label className="checkbox-row"><input type="checkbox" name="allowCondolences" defaultChecked /><span>السماح برسائل التعزية</span></label>
        <label className="checkbox-row"><input type="checkbox" name="moderationRequired" defaultChecked /><span>لا يظهر أي محتوى زائر إلا بعد موافقة الأسرة</span></label>
      </section>

      <section className="wizard-step" data-step="6" hidden={step !== 6}>
        <h2>راجع ثم احفظ</h2><p>هذه معاينة مبنية على البيانات التي أدخلتها. احفظ كمسودة أولًا، أو انشر الآن وفق إعداد الخصوصية.</p>
        <div className="notice"><strong>{preview.name}</strong><br />بعد الحفظ ستجد أقسام الصور والخط الزمني والأعمال الخيرية والإشراف في صفحة الإدارة.</div>
        <label className="checkbox-row"><input type="checkbox" name="publish" /><span>انشر الصفحة الآن واجعلها متاحة وفق إعداد الخصوصية</span></label>
        <p className="field-hint">بالضغط على «حفظ الصفحة» أنت تقر بأن لديك تفويضًا مناسبًا من الأسرة وبحق استخدام الصور والتسجيلات التي ترفعها.</p>
      </section>

      <div className="wizard-actions">
        {step > 0 ? <button type="button" className="btn btn-quiet" onClick={previous}><ArrowRight size={15} />السابق</button> : <span />}
        {step < steps.length - 1 ? <button type="button" className="btn btn-primary" onClick={next}>التالي<ArrowLeft size={15} /></button> : <SubmitButton pending="جارٍ حفظ الصفحة…"><Check size={15} />حفظ الصفحة</SubmitButton>}
      </div>
      {state.error && <p className="form-message error" role="alert">{state.error}</p>}
    </div>

    <aside className="preview-wrap">
      <div className="preview-label">معاينة حقيقية قبل الحفظ</div>
      <div className="preview-frame"><div className={`preview-page memorial-theme-${preview.theme}`}>
        <div className="preview-cover">{preview.cover && <img src={preview.cover} alt="معاينة الغلاف" />}</div>
        <div className="preview-body">
          <div className="preview-portrait">{preview.portrait ? <img src={preview.portrait} alt="معاينة الصورة" /> : preview.name.charAt(0)}</div>
          <h3>{preview.name}</h3><p>{preview.epitaph}</p>
          <div className="preview-content">{preview.memory ? <><strong>أول ذكرى</strong><p>{preview.memory}</p></> : preview.biography ? <><strong>السيرة</strong><p>{preview.biography.slice(0, 240)}{preview.biography.length > 240 ? "…" : ""}</p></> : <p>ستظهر السيرة والذكريات هنا بحسب ما تكتبه.</p>}</div>
        </div>
      </div></div>
    </aside>
  </form>;
}
