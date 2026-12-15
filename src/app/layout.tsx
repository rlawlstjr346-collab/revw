import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Noto_Sans_KR, Plus_Jakarta_Sans } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SITE_URL } from "@/lib/site";
import { readManifest } from "@/lib/snapshot-store";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-jakarta" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-jetbrains" });
const notoKr = Noto_Sans_KR({ subsets: ["latin"], weight: ["400", "500", "700", "800"], variable: "--font-noto-kr", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "revw — 영상 리뷰 × 실사용 글 여론 격차 판독", template: "%s | revw" },
  description: "아무 기기나 입력하면 유튜브 리뷰와 실사용 글을 실시간으로 수집해 6개 축별 여론 격차를 판독합니다.",
  alternates: { types: { "application/rss+xml": `${SITE_URL}/rss.xml` } },
};

export const viewport: Viewport = { themeColor: "#F7F7F5", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const manifest = await readManifest();
  return (
    <html lang="ko" className={`${jakarta.variable} ${jetbrains.variable} ${notoKr.variable}`}>
      <body className="min-h-dvh antialiased">
        <SiteHeader count={manifest.devices.length} />
        <main className="wrap pb-24" style={{ paddingTop: "calc(var(--header-h) + var(--gap) * 2)" }}>
          {children}
        </main>
        <footer className="wrap border-t hairline py-8 text-[length:var(--fs-xs)] text-[color:var(--meta)]">
          revw는 공개 검색 결과에서 축·극성·수치 팩트와 출처 URL만 추출하고 원문은 저장하지 않습니다. 모든 증언 카드는 재구성된 간접 화법이며 원문은 출처 링크에서 확인할 수 있어요.
        </footer>
      </body>
    </html>
  );
}
