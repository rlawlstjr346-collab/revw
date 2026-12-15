import { isRelevant } from "../device-resolver";
import { EXTRACTOR_VERSION, extractMentions, hasLongTerm } from "../fact-extractor";
import { fetchDerived } from "../http";
import type { AxisDef, Channel, ChannelRun, Domain, HarvestDoc, ResolvedDevice } from "../types";
import { stripTags } from "./naver-kr";

const FRESH = 12 * 3600 * 1000;

function toDoc(
  channel: Channel,
  url: string,
  sourceLabel: string,
  text: string,
  device: ResolvedDevice,
  axes: AxisDef[],
): HarvestDoc | null {
  if (!/^https:\/\//.test(url) || !isRelevant(text, device.matchGroups)) return null;
  const longTerm = hasLongTerm(text);
  return {
    id: url,
    channel,
    region: "global",
    medium: "text",
    url,
    sourceLabel,
    longTerm,
    mentions: extractMentions(text, axes, { medium: "text", longTerm }),
  };
}

const compact = <T,>(xs: (T | null)[]) => xs.filter((x): x is T => x !== null);

// ---- Hacker News (Algolia) ----
interface HnHit { objectID: string; title?: string; story_text?: string; comment_text?: string; story_title?: string }
export function parseHn(body: string, device: ResolvedDevice, axes: AxisDef[]): HarvestDoc[] {
  const hits = (JSON.parse(body) as { hits: HnHit[] }).hits ?? [];
  return compact(
    hits.map((h) =>
      toDoc(
        "hn",
        `https://news.ycombinator.com/item?id=${h.objectID}`,
        "news.ycombinator.com",
        stripTags(`${h.title ?? h.story_title ?? ""}. ${h.story_text ?? ""} ${h.comment_text ?? ""}`),
        device,
        axes,
      ),
    ),
  );
}

async function harvestHn(device: ResolvedDevice, axes: AxisDef[], key: string) {
  const q = encodeURIComponent(device.queryEn);
  const [stories, comments] = await Promise.all(
    [`tags=story&hitsPerPage=15`, `tags=comment&hitsPerPage=30`].map((t) =>
      fetchDerived(`https://hn.algolia.com/api/v1/search?query=${q}&${t}`, key, (b) => parseHn(b, device, axes), { timeoutMs: 4000, freshMs: FRESH }),
    ),
  );
  return [...stories, ...comments];
}

// ---- Lemmy ----
interface LemmySearch {
  posts?: { post: { name: string; body?: string; ap_id: string } }[];
  comments?: { comment: { content: string; ap_id: string }; post: { name: string } }[];
}
export function parseLemmy(body: string, device: ResolvedDevice, axes: AxisDef[]): HarvestDoc[] {
  const j = JSON.parse(body) as LemmySearch;
  const host = (u: string) => new URL(u).host;
  return compact([
    ...(j.posts ?? []).map((p) => toDoc("lemmy", p.post.ap_id, host(p.post.ap_id), `${p.post.name}. ${p.post.body ?? ""}`, device, axes)),
    ...(j.comments ?? []).map((c) => toDoc("lemmy", c.comment.ap_id, host(c.comment.ap_id), `${c.post.name}. ${c.comment.content}`, device, axes)),
  ]);
}

async function harvestLemmy(device: ResolvedDevice, axes: AxisDef[], key: string) {
  return fetchDerived(
    `https://lemmy.world/api/v3/search?q=${encodeURIComponent(device.queryEn)}&type_=All&limit=15`,
    key,
    (b) => parseLemmy(b, device, axes),
    { timeoutMs: 4200, freshMs: FRESH },
  );
}

// ---- Discourse ----
export const DISCOURSE_BY_DOMAIN: Record<Domain, string[]> = {
  audio: ["www.elektronauts.com", "forum.level1techs.com"],
  laptop_pc: ["community.frame.work", "forum.level1techs.com"],
  camera: ["discuss.pixls.us", "forum.level1techs.com"],
  peripherals: ["www.keebtalk.com", "forum.level1techs.com"],
  mobile_handheld: ["forum.level1techs.com", "community.frame.work"],
  display: ["forum.level1techs.com", "community.frame.work"],
  general_gear: ["forum.level1techs.com", "www.elektronauts.com"],
};

interface DiscourseSearch {
  posts?: { id: number; topic_id: number; post_number: number; blurb: string }[];
  topics?: { id: number; slug: string; title: string }[];
}
export function parseDiscourse(body: string, host: string, device: ResolvedDevice, axes: AxisDef[]): HarvestDoc[] {
  const j = JSON.parse(body) as DiscourseSearch;
  const topics = new Map((j.topics ?? []).map((t) => [t.id, t]));
  return compact(
    (j.posts ?? []).map((p) => {
      const t = topics.get(p.topic_id);
      if (!t) return null;
      return toDoc("discourse", `https://${host}/t/${t.slug}/${t.id}/${p.post_number}`, host, `${t.title}. ${stripTags(p.blurb)}`, device, axes);
    }),
  );
}

async function harvestDiscourse(device: ResolvedDevice, axes: AxisDef[], key: string) {
  const hosts = DISCOURSE_BY_DOMAIN[device.domain];
  const settled = await Promise.allSettled(
    hosts.map((h) =>
      fetchDerived(
        `https://${h}/search.json?q=${encodeURIComponent(device.queryEn)}`,
        key,
        (b) => parseDiscourse(b, h, device, axes),
        { timeoutMs: 4500, freshMs: FRESH, headers: { Accept: "application/json" } },
      ),
    ),
  );
  if (settled.every((s) => s.status === "rejected")) throw new Error("discourse: all forums failed");
  return settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
}

export interface ForumHarvest {
  docs: HarvestDoc[];
  runs: ChannelRun[];
}

export async function harvestGlobalForums(device: ResolvedDevice, axes: AxisDef[]): Promise<ForumHarvest> {
  const key = `forum:v${EXTRACTOR_VERSION}:${device.domain}:${device.matchGroups.flat().join(",")}`;
  const jobs: [Channel, () => Promise<HarvestDoc[]>][] = [
    ["hn", () => harvestHn(device, axes, key)],
    ["lemmy", () => harvestLemmy(device, axes, key)],
    ["discourse", () => harvestDiscourse(device, axes, key)],
  ];
  const results = await Promise.all(
    jobs.map(async ([channel, fn]) => {
      const t = Date.now();
      try {
        const docs = await fn();
        return { docs, run: { channel, ok: true, ms: Date.now() - t, docs: docs.length } as ChannelRun };
      } catch (e) {
        return { docs: [] as HarvestDoc[], run: { channel, ok: false, ms: Date.now() - t, docs: 0, note: (e as Error).message.slice(0, 80) } as ChannelRun };
      }
    }),
  );
  const seen = new Set<string>();
  const docs = results.flatMap((r) => r.docs).filter((d) => !seen.has(d.url) && !!seen.add(d.url));
  return { docs, runs: results.map((r) => r.run) };
}
