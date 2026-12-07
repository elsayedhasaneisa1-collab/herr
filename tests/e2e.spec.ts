import { test, expect, type Page } from "@playwright/test";
import path from "path";

const baseURL = "http://127.0.0.1:3000";
const errors: string[] = [];

function watch(page: Page) {
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${page.url()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
}

test.describe.configure({ mode: "serial" });

test("public design, navigation, RTL, dark mode and responsive layout", async ({ page }) => {
  watch(page);
  await page.goto(baseURL);
  await expect(page).toHaveTitle(/سيرتنا/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("للسِيَر");
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(baseURL);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow, `horizontal overflow at ${width}`).toBe(false);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "فتح القائمة" }).click();
  await expect(page.getByRole("dialog", { name: "قائمة التنقل" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "تفعيل الوضع الداكن" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto(`${baseURL}/archive`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ذاكرة");
  await page.goto(`${baseURL}/pricing`);
  await expect(page.getByRole("heading", { name: "الباقات والأسعار" })).toHaveCount(0);
  await expect(page.locator(".price-column")).toHaveCount(3);
  const response = await page.goto(`${baseURL}/not-a-real-page`);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ربما ضلّت");
  const manifest = await page.request.get(`${baseURL}/manifest.webmanifest`);
  expect(manifest.ok()).toBeTruthy();
  expect((await manifest.json()).icons.some((icon: { type: string }) => icon.type === "image/png")).toBeTruthy();
});

test("registration, wizard, publish, media, contribution, moderation and admin", async ({ page, context }) => {
  watch(page);
  await context.grantPermissions(["notifications"], { origin: baseURL });
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto(`${baseURL}/auth/register`);
  await page.locator('input[name="name"]').fill("مستخدم الاختبار الحقيقي");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill("StrongPass123");
  await page.locator('input[name="consent"]').check();
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await page.waitForURL("**/dashboard?welcome=1", { timeout: 30000 });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("مستخدم");

  await page.goto(`${baseURL}/dashboard/memorials/new`);
  await page.locator('input[name="fullName"]').fill("اسم تجريبي لاختبار النظام");
  await page.locator('input[name="birthDate"]').fill("1950-01-01");
  await page.locator('input[name="deathDate"]').fill("2020-01-01");
  await page.locator('input[name="epitaph"]').fill("عبارة اختبار حقيقية لمسار النظام");
  await page.locator('input[name="slug"]').fill(`e2e-${Date.now()}`);
  await page.getByRole("button", { name: "التالي" }).click();
  await page.locator('input[name="portrait"]').setInputFiles(path.join(process.cwd(), "public/images/brand-mark.png"));
  await page.locator('input[name="cover"]').setInputFiles(path.join(process.cwd(), "public/images/hero-archive.jpg"));
  await page.getByRole("button", { name: "التالي" }).click();
  await page.locator('textarea[name="biography"]').fill("هذه سيرة يستخدمها اختبار النظام للتأكد من حفظ النص العربي وعرضه في الصفحة العامة.");
  await page.locator('textarea[name="legacy"]').fill("أثر طيب يختبر مسار الحفظ والعرض.");
  await page.getByRole("button", { name: "التالي" }).click();
  await page.locator('input[name="memoryTitle"]').fill("محطة اختبار");
  await page.locator('input[name="memoryYear"]').fill("1990");
  await page.locator('textarea[name="memoryDescription"]').fill("ذكرى اختبار تُحفظ في الخط الزمني.");
  await page.getByRole("button", { name: "التالي" }).click();
  await page.locator('label.theme-option', { hasText: "الطين" }).click();
  await page.getByRole("button", { name: "التالي" }).click();
  await page.locator('select[name="visibility"]').selectOption("public");
  await page.getByRole("button", { name: "التالي" }).click();
  await expect(page.locator(".preview-page")).toContainText("اسم تجريبي لاختبار النظام");
  await page.locator('input[name="publish"]').check();
  await page.getByRole("button", { name: "حفظ الصفحة" }).click();
  await page.waitForURL(/\/dashboard\/memorials\/[0-9a-f-]+\?created=1/, { timeout: 45000 });
  await expect(page.getByText("تم إنشاء الصفحة")).toBeVisible();

  const memorialUrl = page.url();
  const memorialId = memorialUrl.match(/memorials\/([0-9a-f-]+)/)?.[1];
  expect(memorialId).toBeTruthy();
  const [publicPage] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "عرض الصفحة" }).first().click()]);
  await publicPage.waitForURL(/\/m\/e2e-/);
  await expect(publicPage.locator(".memorial-name")).toHaveText("اسم تجريبي لاختبار النظام");
  await expect(publicPage.getByText("محطة اختبار")).toBeVisible();
  const publicUrl = publicPage.url();
  page = publicPage;

  await page.locator('select[name="kind"]').selectOption("prayer");
  await page.locator('input[name="authorName"]').fill("زائر الاختبار");
  await page.locator('textarea[name="content"]').fill("دعاء اختبار حقيقي يصل إلى الأسرة للمراجعة.");
  await page.locator('input[name="consent"]').check();
  await page.getByRole("button", { name: "إرسال إلى الأسرة" }).click();
  await expect(page.getByRole("status").filter({ hasText: "وصلت مشاركتك إلى الأسرة" })).toBeVisible({ timeout: 20000 });

  await page.goto(`${baseURL}/dashboard/memorials/${memorialId}?tab=moderation`);
  await expect(page.getByText("زائر الاختبار")).toBeVisible();
  await page.getByRole("button", { name: "موافقة" }).first().click();
  await page.waitForTimeout(1200);
  await page.goto(publicUrl);
  await expect(page.getByText("دعاء اختبار حقيقي يصل إلى الأسرة للمراجعة.")).toBeVisible();
  await expect(page.getByText("زائر الاختبار")).toBeVisible();

  const mediaSrc = await page.locator(".memorial-visual img").first().getAttribute("src");
  const mediaResponse = await page.request.get(new URL(mediaSrc!, baseURL).toString());
  expect(mediaResponse.ok()).toBeTruthy();

  await page.goto(`${baseURL}/admin`);
  await expect(page.getByRole("heading", { name: "نبض المنصة" })).toBeVisible();
  for (const route of ["/admin/users", "/admin/memorials", "/admin/reports", "/admin/payments", "/admin/content", "/admin/support", "/admin/audit"]) {
    const response = await page.goto(`${baseURL}${route}`);
    expect(response?.status(), route).toBe(200);
  }

  await page.goto(`${baseURL}/dashboard/settings`);
  await page.getByRole("button", { name: "تفعيل إشعارات هذا الجهاز" }).dispatchEvent("click");
  await expect(page.getByText("تم تفعيل إشعارات هذا الجهاز")).toBeVisible({ timeout: 20000 });

  const swReady = await page.evaluate(async () => Boolean(await navigator.serviceWorker.ready));
  expect(swReady).toBeTruthy();

  expect(errors, errors.join("\n")).toEqual([]);
});
