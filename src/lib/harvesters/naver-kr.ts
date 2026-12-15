import { isRelevant } from "../device-resolver";
import { EXTRACTOR_VERSION, extractMentions, hasLongTerm } from "../fact-extractor";
import { fetchDerived } from "../http";
import type { AxisDef, HarvestDoc, ResolvedDevice } from "../types";

const ENTITY: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
export const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITY[m] ?? m).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
export const stripTags = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const POST_URL = /^https:\/\/(?:m\.)?(?:blog|cafe)\.naver\.com\/[A-Za-z0-9_-]+\/\d{5,}$/;

/** Parse Naver blog-tab HTML → per-post fact records (text exists only inside this function). */
export function parseNaverBlog(html: string, device: ResolvedDevice, axes: AxisDef[], defectQuery = false): HarvestDoc[] {
  const byUrl = new Map<string, string[]>();
  for (const m of html.matchAll(/<a\s([^>]*?)>([\s\S]*?)<\/a>/g)) {
    const attrs = m[1];
    if (!/data-heatmap-target="\.link"/.test(attrs)) continue;
    const href = decode(attrs.match(/href="([^"]+)"/)?.[1] ?? "");
    if (!POST_URL.test(href)) continue;
    const text = stripTags(m[2]).replace(/새 창 열림/g, "").trim();
    if (!text) continue;
    const list = byUrl.get(href) ?? [];
    list.push(text);
    byUrl.set(href, list);
  }
  const docs: HarvestDoc[] = [];
  for (const [url, parts] of byUrl) {
    const text = parts.join(". ");
    if (!isRelevant(text, device.matchGroups)) continue;
    const longTerm = hasLongTerm(text);
    docs.push({
      id: url,
      channel: "naver",
      region: "kr",
      medium: "text",
      url,
      sourceLabel: new URL(url).host,
      longTerm,
      mentions: extractMentions(text, axes, { medium: "text", longTerm, defectQuery }),
    });
  }
  return docs;
}

export async function harvestNaver(device: ResolvedDevice, axes: AxisDef[]): Promise<HarvestDoc[]> {
  // balanced sample: two neutral usage queries + one long-term verification query
  const queries: [string, boolean][] = [
    [`${device.queryKo} 실사용 후기`, false],
    [`${device.queryKo} 장단점 사용기`, false],
    [`${device.queryKo} 1년 후기 단점`, true],
  ];
  const settled = await Promise.allSettled(
    queries.map(([q, defect]) =>
      fetchDerived(
        `https://search.naver.com/search.naver?where=blog&query=${encodeURIComponent(q)}`,
        `naver:v${EXTRACTOR_VERSION}:${device.domain}:${device.matchGroups.flat().join(",")}`,
        (html) => parseNaverBlog(html, device, axes, defect),
        { timeoutMs: 4200, freshMs: 12 * 3600 * 1000 },
      ),
    ),
  );
  const seen = new Map<string, HarvestDoc>();
  let failures = 0;
  for (const s of settled) {
    if (s.status === "rejected") {
      failures++;
      continue;
    }
    for (const d of s.value) if (!seen.has(d.url)) seen.set(d.url, d);
  }
  if (failures === queries.length) throw new Error("naver: all queries failed");
  return [...seen.values()];
}
