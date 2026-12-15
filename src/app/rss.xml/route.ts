import { SITE_URL } from "@/lib/site";
import { readManifest } from "@/lib/snapshot-store";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const { devices, updatedAt } = await readManifest();
  const items = devices
    .map((d) => {
      const link = `${SITE_URL}/device/${d.slug}`;
      return `    <item>
      <title>${esc(`${d.nameKo} 실사용 후기·단점·유튜브 여론 비교`)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${esc(`영상 ${d.videoComposite}점 vs 실사용 글 ${d.textComposite}점 · 종합 괴리 ${d.compositeGapScore}pt. ${d.verdict}`)}</description>
      <pubDate>${new Date(d.harvestedAt).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>revw — 영상 리뷰 × 실사용 글 여론 격차 판독</title>
    <link>${SITE_URL}/</link>
    <description>기기별 유튜브 리뷰와 실사용 글 여론 격차 실측 리포트</description>
    <language>ko</language>
    <lastBuildDate>${new Date(updatedAt).toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}
