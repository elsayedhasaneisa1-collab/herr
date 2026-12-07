import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { MotionProvider, PageTransition } from "@/components/motion";
import { PwaProvider } from "@/components/pwa-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: { default: "سيرتنا — سِيَرٌ تبقى، وحكاياتٌ تُروى", template: "%s | سيرتنا" },
  description: "أرشيف عائلي عربي هادئ لحفظ سيرة المتوفين وذكرياتهم وأدعية أسرتهم، بخصوصية تحت سيطرة الأسرة.",
  applicationName: "سيرتنا",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "سيرتنا", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: { title: "سيرتنا", description: "سِيَرٌ تبقى، وحكاياتٌ تُروى.", locale: "ar_EG", type: "website", images: [{ url: "/images/hero-archive.jpg", alt: "أرشيف سيرتنا العائلي" }] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F7F4ED", colorScheme: "light dark" };
const themeScript = `try{var t=localStorage.getItem('seeratna-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <a className="skip-link" href="#main-content">انتقل إلى المحتوى</a>
        <MotionProvider><PwaProvider><PageTransition>{children}</PageTransition></PwaProvider></MotionProvider>
        <Toaster position="bottom-left" dir="rtl" toastOptions={{ className: "seeratna-toast" }} closeButton richColors={false} />
      </body>
    </html>
  );
}
