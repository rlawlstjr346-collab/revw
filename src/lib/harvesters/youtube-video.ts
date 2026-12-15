import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { isRelevant } from "../device-resolver";
import { EXTRACTOR_VERSION, extractMentions, isSponsored, keyHit } from "../fact-extractor";
import { fetchDerived, fetchText } from "../http";
import type { AxisDef, ChapterMark, HarvestDoc, Mention, Region, ResolvedDevice, VideoMeta } from "../types";

/** RAM-only search hit; title/snippet are discarded after fact extraction. */
export interface RawVideo {
  videoId: string;
  title: string;
  snippet: string;
  channelName: string;
  lengthSec: number;
  viewCount: number;
  region: Region;
}

const runsText = (o: unknown): string => {
  const r = o as { runs?: { text: string }[]; simpleText?: string } | undefined;
  return r?.simpleText ?? r?.runs?.map((x) => x.text).join("") ?? "";
};

export function toSec(t: string): number {
  const p = t.split(":").map(Number);
  if (p.some((n) => Number.isNaN(n))) return 0;
  return p.reduce((acc, n) => acc * 60 + n, 0);
}

export function parseViews(s: string): number {
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*(억|만|천|[KMB])?/i);
  if (!m) return 0;
  const mul: Record<string, number> = { 억: 1e8, 만: 1e4, 천: 1e3, k: 1e3, m: 1e6, b: 1e9 };
  return Math.round(Number(m[1]) * (m[2] ? mul[m[2].toLowerCase()] ?? 1 : 1));
}

function extractJson(html: string, marker: string): unknown {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  const start = html.indexOf("{", i);
  let depth = 0;
  let inStr = false;
  for (let j = start; j < html.length; j++) {
    const c = html[j];
    if (inStr) {
      if (c === "\\") j++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return JSON.parse(html.slice(start, j + 1));
  }
  return null;
}

export function parseSearch(html: string, region: Region): RawVideo[] {
  const data = extractJson(html, "var ytInitialData");
  const out: RawVideo[] = [];
  const walk = (o: unknown) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(walk);
    const rec = o as Record<string, unknown>;
    const vr = rec.videoRenderer as Record<string, unknown> | undefined;
    if (vr?.videoId) {
      const snippets = (vr.detailedMetadataSnippets as { snippetText: unknown }[] | undefined) ?? [];
      out.push({
        videoId: String(vr.videoId),
        title: runsText(vr.title),
        snippet: [...snippets.map((s) => runsText(s.snippetText)), runsText(vr.descriptionSnippet)].join(" "),
        channelName: (runsText(vr.ownerText) || runsText(vr.longBylineText)).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").trim(),
        lengthSec: toSec(runsText(vr.lengthText)),
        viewCount: parseViews(runsText(vr.viewCountText)),
        region,
      });
      return;
    }
    for (const v of Object.values(rec)) walk(v);
  };
  walk(data);
  return out;
}

export async function searchYouTube(query: string, region: Region): Promise<RawVideo[]> {
  const loc = region === "kr" ? "&hl=ko&gl=KR" : "&hl=en&gl=US";
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}${loc}`;
  let html: string;
  try {
    html = await fetchText(url, { timeoutMs: 4500 });
  } catch (e) {
    if ((e as Error).name !== "TimeoutError") throw e;
    html = await fetchText(url, { timeoutMs: 4500 }); // one retry on a slow 1.8MB page
  }
  return parseSearch(html, region);
}

const CONS_CH = /단점|아쉬|불만|cons\b|negative|downside|issue|problem|complain|dislike/i;
const VERDICT_CH = /총평|결론|정리|마무리|verdict|conclusion|final|summary|should you buy|worth it|wrap/i;

export function parseChapters(description: string, axes: AxisDef[]): ChapterMark[] {
  const marks: ChapterMark[] = [];
  const lines = description.split("\n");
  let count = 0;
  for (const line of lines) {
    const m = line.match(/^\s*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.{2,80})$/);
    if (!m) continue;
    count++;
    const sec = toSec(m[1]);
    const label = m[2].toLowerCase();
    if (CONS_CH.test(label)) marks.push({ sec, kind: "cons" });
    else if (VERDICT_CH.test(label)) marks.push({ sec, kind: "verdict" });
    else {
      const axis = axes.find((a) => a.keys.some((k) => keyHit(label, k)));
      if (axis) marks.push({ sec, kind: "axis", axis: axis.key });
    }
  }
  return count >= 3 ? marks : [];
}

interface WatchFacts {
  sponsored: boolean;
  lengthSec: number;
  chapters: ChapterMark[];
  mentions: Mention[];
}

export function parseWatch(html: string, axes: AxisDef[]): WatchFacts {
  const pr = extractJson(html, "ytInitialPlayerResponse = ") as { videoDetails?: { shortDescription?: string; lengthSeconds?: string } } | null;
  const desc = pr?.videoDetails?.shortDescription ?? "";
  const sponsored = isSponsored(desc) || /"paidContentOverlay|isPaidPromotion\W+true/.test(html);
  // chapter-title lines are labels, not prose: strip them before extracting
  const prose = desc
    .split("\n")
    .filter((l) => !/^\s*\(?(?:\d{1,2}:)?\d{1,2}:\d{2}/.test(l) && !/https?:\/\//.test(l))
    .join("\n");
  return {
    sponsored,
    lengthSec: Number(pr?.videoDetails?.lengthSeconds ?? 0),
    chapters: parseChapters(desc, axes),
    mentions: extractMentions(prose, axes, { medium: "video", sponsored }),
  };
}

// ---------- optional yt-dlp subtitle facts (concurrency 1, permanent fact cache) ----------

let ytdlpAvailable: Promise<boolean> | null = null;
function hasYtDlp(): Promise<boolean> {
  if (process.env.VERCEL) return Promise.resolve(false);
  ytdlpAvailable ??= new Promise((res) => execFile("yt-dlp", ["--version"], { timeout: 3000 }, (err) => res(!err)));
  return ytdlpAvailable;
}

let mutex: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = mutex.then(fn, fn);
  mutex = run.catch(() => undefined);
  return run;
}

const SUB_DIR = path.join(process.cwd(), ".cache", "yt-subs");

export function subtitleMentions(
  json3: { events?: { tStartMs?: number; segs?: { utf8?: string }[] }[] },
  axes: AxisDef[],
  meta: { lengthSec: number; chapters: ChapterMark[]; sponsored: boolean },
): Mention[] {
  const events = (json3.events ?? []).filter((e) => e.segs?.length);
  const consStarts = meta.chapters.filter((c) => c.kind !== "axis").map((c) => c.sec);
  const out: Mention[] = [];
  for (let i = 0; i < events.length; i += 4) {
    const win = events.slice(i, i + 4);
    const text = win.map((e) => e.segs!.map((s) => s.utf8 ?? "").join("")).join(" ").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const tSec = Math.floor((win[0].tStartMs ?? 0) / 1000);
    const inCons =
      consStarts.some((s) => tSec >= s && tSec < s + 150) || (meta.lengthSec > 0 && tSec > meta.lengthSec * 0.85);
    out.push(...extractMentions(`${text}.`, axes, { medium: "video", tSec, inConsChapter: inCons, sponsored: meta.sponsored }));
  }
  return out;
}

export async function subtitleFacts(
  videoId: string,
  lang: "ko" | "en",
  axes: AxisDef[],
  domainKey: string,
  meta: { lengthSec: number; chapters: ChapterMark[]; sponsored: boolean },
): Promise<Mention[] | null> {
  const cacheFile = path.join(SUB_DIR, `${videoId}.json`);
  try {
    const c = JSON.parse(await readFile(cacheFile, "utf8")) as { domain: string; mentions: Mention[] };
    if (c.domain === domainKey) return c.mentions;
  } catch {
    /* miss */
  }
  if (!(await hasYtDlp())) return null;
  return exclusive(async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "revw-sub-"));
    try {
      await new Promise<void>((res, rej) =>
        execFile(
          "yt-dlp",
          ["--skip-download", "--write-subs", "--write-auto-subs", "--sub-langs", lang, "--sub-format", "json3", "--no-warnings", "--no-playlist", "-o", path.join(dir, "%(id)s.%(ext)s"), `https://www.youtube.com/watch?v=${videoId}`],
          { timeout: 4500 },
          (err) => (err ? rej(err) : res()),
        ),
      );
      const file = (await readdir(dir)).find((f) => f.endsWith(".json3"));
      if (!file) return null;
      const mentions = subtitleMentions(JSON.parse(await readFile(path.join(dir, file), "utf8")), axes, meta);
      try {
        await mkdir(SUB_DIR, { recursive: true });
        await writeFile(cacheFile, JSON.stringify({ domain: domainKey, mentions }));
      } catch {
        /* read-only fs */
      }
      return mentions;
    } catch {
      return null; // 429 / timeout → graceful fallback to search + description facts
    } finally {
      await rm(dir, { recursive: true, force: true }); // raw transcript discarded immediately
    }
  });
}

// ---------- harvester ----------

export interface YouTubeHarvest {
  docs: HarvestDoc[];
  videos: VideoMeta[];
}

export async function harvestYouTube(
  device: ResolvedDevice,
  axes: AxisDef[],
  pre?: Promise<RawVideo[]>,
): Promise<YouTubeHarvest> {
  // neutral representative reviews; "장단점" is a balanced auxiliary, never a cons-only query
  const [ko, en, koAux] = await Promise.allSettled([
    pre ?? searchYouTube(`${device.queryKo} 리뷰`, "kr"),
    searchYouTube(`${device.queryEn} review`, "global"),
    searchYouTube(`${device.queryKo} 장단점`, "kr"),
  ]);
  if (ko.status === "rejected" && en.status === "rejected") {
    const why = (r: PromiseRejectedResult) => `${(r.reason as Error).name}:${(r.reason as Error).message}`.slice(0, 60);
    throw new Error(`youtube: search failed (${why(ko)} | ${why(en)})`);
  }
  const pick = (r: PromiseSettledResult<RawVideo[]>) =>
    (r.status === "fulfilled" ? r.value : []).filter((v) => isRelevant(`${v.title} ${v.snippet}`, device.matchGroups)).slice(0, 8);
  const seen = new Set<string>();
  const list = [...pick(ko), ...pick(en), ...pick(koAux).slice(0, 4)].filter((v) => !seen.has(v.videoId) && !!seen.add(v.videoId));

  const domainKey = `v${EXTRACTOR_VERSION}:${device.domain}:${device.slug}`;
  const deep = [
    ...list.filter((v) => v.region === "kr").slice(0, 3),
    ...list.filter((v) => v.region === "global").slice(0, 3),
  ];
  const watch = new Map<string, WatchFacts>();
  await Promise.allSettled(
    deep.map(async (v) => {
      const f = await fetchDerived(
        `https://www.youtube.com/watch?v=${v.videoId}`,
        `yt-watch:${domainKey}`,
        (html) => parseWatch(html, axes),
        { timeoutMs: 4200, freshMs: 24 * 3600 * 1000 },
      );
      watch.set(v.videoId, f);
    }),
  );

  // representative reviews: top English + top Korean, one yt-dlp call at a time
  const subTargets = [list.find((v) => v.region === "global"), list.find((v) => v.region === "kr")].filter((v): v is RawVideo => !!v);
  const subs = new Map<string, Mention[]>();
  for (const t of subTargets) {
    const w = watch.get(t.videoId);
    const m = await subtitleFacts(t.videoId, t.region === "kr" ? "ko" : "en", axes, domainKey, {
      lengthSec: w?.lengthSec || t.lengthSec,
      chapters: w?.chapters ?? [],
      sponsored: w?.sponsored ?? false,
    });
    if (m) subs.set(t.videoId, m);
  }

  const docs: HarvestDoc[] = [];
  const videos: VideoMeta[] = [];
  for (const v of list) {
    const w = watch.get(v.videoId);
    const sponsored = w?.sponsored ?? isSponsored(v.snippet);
    const mentions = [
      ...extractMentions(`${v.title}. ${v.snippet}`, axes, { medium: "video", sponsored }),
      ...(w?.mentions ?? []),
      ...(subs.get(v.videoId) ?? []),
    ];
    const url = `https://www.youtube.com/watch?v=${v.videoId}`;
    docs.push({ id: url, channel: "youtube", region: v.region, medium: "video", url, sourceLabel: `YouTube · ${v.channelName || "채널"}`, longTerm: false, mentions });
    videos.push({
      videoId: v.videoId,
      channelName: v.channelName,
      lengthSec: w?.lengthSec || v.lengthSec,
      viewCount: v.viewCount,
      region: v.region,
      sponsored,
      chapters: w?.chapters ?? [],
      subtitleFacts: subs.has(v.videoId),
    });
  }
  return { docs, videos };
}
