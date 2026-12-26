import type { Metadata } from "next";
import Script from "next/script";
import { foundationThemeInitScript } from "@/frontend/features/foundation/foundation-theme-config";
import "./globals.css";

export const metadata: Metadata = {
  title: "IELTS Reading & Listening",
  description:
    "Luyện đọc và nghe, trải nghiệm chế độ thi thử và xem lại kết quả để hiểu rõ bài làm của bạn.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <Script
          id="foundation-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: foundationThemeInitScript }}
        />
      </head>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
