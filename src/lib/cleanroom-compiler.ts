import { axesFor } from "./device-resolver";
import type {
  AxisScore,
  Badge,
  Channel,
  HarvestBundle,
  HarvestDoc,
  InsufficientResult,
  Medium,
  Mention,
  PlatformShare,
  Polarity,
  Region,
  Snapshot,
  Testimony,
  TimestampLink,
} from "./types";

export const MIN_VALID_DOCS = 3;
export const GAP_ALERT = 15;
/** pseudo-count m: 1–2 mentions move a score only modestly; a sustained pile of complaints still drags it far */
export const ALPHA = 5;
/**
 * Consumer-scale neutral priors (RTINGS / Consumer Reports feel): a product with no complaints on an axis
 * sits near the medium's neutral baseline, and only repeated evidence pulls it away.
 */
export const PRIOR_VIDEO = 0.8;
export const PRIOR_TEXT = 0.74;
const PRIOR_MIXED = (PRIOR_VIDEO + PRIOR_TEXT) / 2;
/** display scale: posterior P(satisfied) ∈ [0,1] maps linearly (monotone) onto 32–95 */
export const SCORE_MIN = 32;
export const SCORE_MAX = 95;
const toScale = (p: number) => SCORE_MIN + (SCORE_MAX - SCORE_MIN) * p;

export const CHANNEL_LABEL: Record<Channel, string> = {
  naver: "네이버 블로그",
  youtube: "YouTube 리뷰",
  hn: "Hacker News",
  lemmy: "Lemmy",
  discourse: "Discourse 포럼",
};

// ---------- Korean particle helper ----------
function hasBatchim(word: string): boolean {
  const c = word.trim().slice(-1);
  const code = c.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/\d/.test(c)) return "013678".includes(c);
  return /[lmnr]$/i.test(c);
}
export function josa(word: string, pair: "이/가" | "을/를" | "은/는" | "과/와"): string {
  const [a, b] = pair.split("/");
  return word + (hasBatchim(word) ? a : b);
}

// ---------- scoring ----------
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round = (n: number) => Math.round(n);

interface Tally { pos: number; neg: number; n: number }
function tally(ms: Mention[]): Tally {
  return {
    pos: sum(ms.filter((m) => m.polarity === 1).map((m) => m.weight)),
    neg: sum(ms.filter((m) => m.polarity === -1).map((m) => m.weight)),
    n: ms.length,
  };
}
/** Beta-binomial posterior mean with an empirical prior μ (pseudo-count α). */
function bayes(t: Tally, mu: number): number {
  return toScale((t.pos + ALPHA * mu) / (t.pos + t.neg + ALPHA));
}


type Flat = Mention & { doc: HarvestDoc };
const flatten = (docs: HarvestDoc[]): Flat[] => docs.flatMap((d) => d.mentions.map((m) => ({ ...m, doc: d })));

/** evidence-weighted mean; axes with no evidence on this side do not contribute */
function composite(scores: { s: number; n: number }[]): number {
  const w = sum(scores.map((x) => x.n));
  return w ? round(sum(scores.map((x) => x.s * x.n)) / w) : round(sum(scores.map((x) => x.s)) / scores.length);
}

function regionalScore(ms: Flat[]): number {
  return round(bayes(tally(ms), PRIOR_MIXED));
}

function topTerms(ms: Flat[], k: number): string[] {
  const c = new Map<string, number>();
  for (const m of ms) if (m.polarity === -1 && m.term !== "아쉬움") c.set(m.term, (c.get(m.term) ?? 0) + m.weight);
  for (const m of ms) if (m.polarity === -1 && m.part) c.set(`${m.part}`, (c.get(m.part) ?? 0) + m.weight * 0.8);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([t]) => t);
}

// ---------- testimonies ----------
function subjectOf(medium: Medium, region: Region, channels: Set<Channel>): string {
  if (medium === "video") return region === "kr" ? "국내 유튜브 리뷰" : "해외 유튜브 리뷰";
  if (region === "kr") return "국내 블로그 실사용 글";
  if (channels.size === 1) {
    const only = [...channels][0];
    if (only === "hn") return "해커뉴스 사용자 글";
    if (only === "lemmy") return "레미 커뮤니티 글";
    if (only === "discourse") return "해외 전문 포럼 글";
  }
  return "해외 포럼 실사용 글";
}

function mode<T>(xs: (T | undefined)[]): T | undefined {
  const c = new Map<T, number>();
  for (const x of xs) if (x !== undefined) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function median(xs: number[]): number | undefined {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

const words = (s: string) => s.split(/[\s·]+/).filter((w) => w.length >= 2);
export const overlaps = (a: string, b: string) => words(a).some((w) => b.includes(w)) || words(b).some((w) => a.includes(w));

function pick(seed: string, options: string[]): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length];
}

export function composeSentence(o: {
  subject: string;
  count: number;
  unit: string;
  polarity: Polarity;
  axisLabel: string;
  term: string;
  part?: string;
  duration?: string;
  hours?: number;
  axisKey: string;
}): string {
  const head = `${o.subject} ${o.count}${o.unit}에서는`;
  const { duration, axisLabel } = o;
  let { part, term } = o;
  // avoid echoing the same noun twice ("무게의 무게 부담", "가격 가치의 가격 대비 가치")
  if (part && overlaps(part, term)) part = undefined;
  if (term !== "아쉬움" && term !== "만족도" && overlaps(axisLabel, term)) term = o.polarity === 1 ? "만족도" : term;
  const seed = `${o.subject}|${axisLabel}|${term}|${part ?? ""}|${o.count}`;
  let clause: string;
  if (o.axisKey === "battery" && o.hours) {
    clause =
      o.polarity === 1
        ? `실사용 기준 배터리가 약 ${o.hours}시간 버텨 충분했`
        : `실사용 배터리가 약 ${o.hours}시간 수준이라 기대보다 짧았`;
  } else if (o.polarity === -1) {
    const generic = term === "아쉬움";
    if (duration && part) clause = generic ? `${duration} 정도 쓰고 나니 ${part} 쪽에서 아쉬움이 커졌` : `${duration} 정도 쓰고 나니 ${part} 쪽에서 ${josa(term, "이/가")} 나타났`;
    else if (duration) clause = generic ? `${duration} 정도 사용한 뒤 ${axisLabel}에 대한 아쉬움이 커졌` : overlaps(axisLabel, term) ? `${duration} 정도 사용한 뒤 ${josa(term, "이/가")} 두드러졌` : `${duration} 정도 사용한 뒤 ${axisLabel} 면에서 ${josa(term, "이/가")} 두드러졌`;
    else if (part)
      clause = generic
        ? pick(seed, [`${josa(part, "을/를")} ${axisLabel}의 가장 아쉬운 지점으로 꼽았`, `${axisLabel} 중에서도 ${part} 쪽이 기대에 못 미쳤`])
        : pick(seed, [`${part}의 ${josa(term, "을/를")} 가장 아쉬운 점으로 꼽았`, `${part} 쪽에서 ${josa(term, "이/가")} 반복해서 신경 쓰였`]);
    else
      clause = generic
        ? pick(seed, [`${axisLabel}에 대한 아쉬움을 분명히 짚었`, `${axisLabel}만큼은 기대보다 부족했`, `${axisLabel} 부분이 가장 아쉬웠`])
        : overlaps(axisLabel, term)
          ? `${josa(term, "이/가")} 분명히 거슬렸`
          : pick(seed, [`${axisLabel} 면에서 ${josa(term, "이/가")} 거슬렸`, `${josa(term, "이/가")} ${axisLabel} 평가를 끌어내렸`]);
  } else {
    const generic = term === "만족도";
    if (duration && part) clause = generic ? `${duration} 넘게 써 보니 ${part} 쪽이 특히 만족스러웠` : `${duration} 넘게 써 보니 ${part}의 ${josa(term, "이/가")} 특히 만족스러웠`;
    else if (duration) clause = generic ? `${duration} 정도 써 본 뒤에도 ${axisLabel}에 만족했` : `${duration} 정도 써 본 뒤에도 ${axisLabel}의 ${josa(term, "이/가")} 그대로였`;
    else if (part)
      clause = generic
        ? pick(seed, [`${josa(part, "을/를")} ${axisLabel}의 장점으로 꼽았`, `${axisLabel} 중에서도 ${part} 쪽이 특히 마음에 들었`])
        : pick(seed, [`${part}의 ${josa(term, "을/를")} 장점으로 꼽았`, `${part} 쪽의 ${josa(term, "이/가")} 기대 이상이었`]);
    else
      clause = generic
        ? pick(seed, [`${axisLabel}에 대한 만족을 분명히 드러냈`, `${axisLabel}만큼은 흠잡을 데가 없었`, `${axisLabel} 부분이 가장 만족스러웠`])
        : pick(seed, [`${axisLabel}에서 ${josa(term, "을/를")} 분명한 장점으로 느꼈`, `${josa(term, "이/가")} ${axisLabel} 평가를 끌어올렸`]);
  }
  return `${head} ${clause}다고 했어요.`;
}

/** quality words that only make sense on certain axes ("색감의 휴대성" must not happen) */
const TERM_AXES: Record<string, string[]> = {
  휴대성: ["portability", "ergonomics", "build"],
  "넉넉한 사용시간": ["battery"],
  "짧은 사용시간": ["battery"],
  "차음 성능": ["anc"],
  정숙성: ["anc", "noise", "thermals", "feel"],
  편안함: ["comfort", "ergonomics", "feel", "usability", "handling"],
  선명함: ["image", "display", "sound", "brightness"],
  "풍부한 표현력": ["sound", "image"],
  "착용 압박": ["comfort", "ergonomics"],
  "열감·땀": ["comfort", "thermals"],
  "바람 소리 유입": ["anc", "mic"],
};
export function normTerm(term: string, axis: string, polarity: Polarity): string {
  const ok = TERM_AXES[term];
  if (!ok || ok.includes(axis)) return term;
  return polarity === 1 ? "만족도" : "아쉬움";
}

function buildTestimonies(flat: Flat[], axisLabel: Record<string, string>): Testimony[] {
  type G = { key: string; axis: string; polarity: Polarity; medium: Medium; region: Region; term: string; items: Flat[] };
  const groups = new Map<string, G>();
  for (const m of flat) {
    const term = normTerm(m.term, m.axis, m.polarity);
    const key = [m.axis, m.polarity, m.doc.medium, m.doc.region, term].join("|");
    const g = groups.get(key) ?? { key, axis: m.axis, polarity: m.polarity, medium: m.doc.medium, region: m.doc.region, term, items: [] };
    g.items.push(m);
    groups.set(key, g);
  }
  const ranked = [...groups.values()]
    .map((g) => {
      const docs = new Set(g.items.map((i) => i.doc.url));
      const specific = (g.term !== "아쉬움" && g.term !== "만족도" ? 1.2 : 0) + (g.items.some((i) => i.part || i.duration || i.hours) ? 0.8 : 0);
      return { g, docs: docs.size, score: sum(g.items.map((i) => i.weight)) + docs.size + specific };
    })
    .sort((a, b) => b.score - a.score || a.g.key.localeCompare(b.g.key));

  const picked: typeof ranked = [];
  const perAxis = new Map<string, number>();
  for (const pass of [2, 3, 99]) {
    for (const r of ranked) {
      if (picked.length >= 14) break;
      if (picked.includes(r)) continue;
      if ((perAxis.get(r.g.axis) ?? 0) >= pass) continue;
      picked.push(r);
      perAxis.set(r.g.axis, (perAxis.get(r.g.axis) ?? 0) + 1);
    }
  }

  return picked.map(({ g, docs }, i) => {
    const channels = new Set(g.items.map((x) => x.doc.channel));
    const part = mode(g.items.map((x) => x.part));
    const duration = mode(g.items.map((x) => x.duration));
    const hours = median(g.items.map((x) => x.hours).filter((h): h is number => h !== undefined));
    const srcMap = new Map<string, string>();
    for (const x of [...g.items].sort((a, b) => b.weight - a.weight)) {
      if (srcMap.size >= 3) break;
      const u = x.tSec !== undefined && x.doc.channel === "youtube" ? `${x.doc.url}&t=${x.tSec}s` : x.doc.url;
      if (![...srcMap.keys()].some((k) => k.startsWith(x.doc.url))) srcMap.set(u, x.doc.sourceLabel);
    }
    const ctx = [
      g.medium === "video" ? "영상 리뷰" : "실사용 글",
      g.region === "kr" ? "국내" : "해외",
      ...(duration ? [`${duration} 사용`] : []),
      ...(g.items.some((x) => x.doc.longTerm) && g.medium === "text" ? ["장기 실사용"] : []),
      ...(part ? [part] : []),
    ];
    return {
      id: `t${i + 1}`,
      axis: g.axis,
      axisLabel: axisLabel[g.axis],
      polarity: g.polarity,
      medium: g.medium,
      region: g.region,
      context: ctx,
      text: composeSentence({
        subject: subjectOf(g.medium, g.region, channels),
        count: docs,
        unit: g.medium === "video" ? "편" : "건",
        polarity: g.polarity,
        axisLabel: axisLabel[g.axis],
        term: g.term,
        part,
        duration,
        hours,
        axisKey: g.axis,
      }),
      mentionCount: docs,
      sources: [...srcMap.entries()].map(([url, label]) => ({ url, label })),
    };
  });
}

// ---------- verdict / badges ----------
function verdictOf(max: AxisScore, vC: number, tC: number, scores: AxisScore[]): string {
  const absMax = Math.abs(max.delta);
  if (absMax < 8) return `영상 리뷰와 실사용 글이 6개 축 모두 ${absMax}pt 이내로 같은 결론을 내렸어요.`;
  if (absMax < GAP_ALERT)
    return `큰 엇갈림은 없어요. 가장 큰 차이도 ${max.label}에서 영상 ${max.videoScore} · 글 ${max.textScore}로 ${absMax}pt 수준이에요.`;
  if (max.delta > 0)
    return `영상 리뷰는 ${josa(max.label, "을/를")} ${max.videoScore}점으로 보지만 실사용 글은 ${max.textScore}점에 그쳐, 이 축에서 ${absMax}pt 과대평가가 가장 커요.`;
  const lifted = scores.filter((s) => s.delta < -8).length;
  return `실사용 글이 ${josa(max.label, "을/를")} 영상보다 ${absMax}pt 더 후하게 평가해요${lifted > 1 ? `. 영상이 덜 짚은 장점이 ${lifted}개 축에 걸쳐 있어요` : ""} (영상 ${vC} · 글 ${tC}).`;
}

/** a "verified" device: both sides high, composites agree, and no measured axis crosses the alert line */
export const VERIFIED_MIN = 75;
export function isVerified(vC: number, tC: number, maxMeasuredGap: number): boolean {
  return vC >= VERIFIED_MIN && tC >= VERIFIED_MIN && Math.abs(vC - tC) < 8 && Math.abs(maxMeasuredGap) < GAP_ALERT;
}

export function badgesOf(vC: number, tC: number, gap: number, regionDiff: number, maxMeasuredGap: number): Badge[] {
  const b: Badge[] = [];
  if (vC >= tC && (vC - tC >= 8 || gap >= 18)) b.push("HYPE_GAP");
  if (tC - vC >= 8) b.push("SLEEPER_HIT");
  if (isVerified(vC, tC, maxMeasuredGap)) b.push("VERIFIED_GEM");
  if (regionDiff <= -10) b.push("KR_PENALTY");
  return b;
}

// ---------- main ----------
export function validDocs(docs: HarvestDoc[]): HarvestDoc[] {
  return docs.filter((d) => d.mentions.length > 0);
}

export function compile(bundle: HarvestBundle, durationMs: number): { snapshot?: Snapshot; insufficient?: InsufficientResult } {
  const { device, docs, videos, runs } = bundle;
  const axes = axesFor(device.domain);
  const byChannel: Partial<Record<Channel, number>> = {};
  for (const d of docs) byChannel[d.channel] = (byChannel[d.channel] ?? 0) + 1;
  const valid = validDocs(docs);
  const validVideos = valid.filter((d) => d.medium === "video").length;
  const validTexts = valid.length - validVideos;
  // Honest Evidence Gate: a gap needs real evidence on both sides — never fill a side with the prior
  const reason =
    valid.length < MIN_VALID_DOCS
      ? `평가 축에 걸리는 유효 근거가 ${valid.length}건이라 ${MIN_VALID_DOCS}건 기준에 못 미쳐요.`
      : validVideos === 0
        ? "영상 리뷰 쪽 유효 근거가 0편이라 영상과 글을 비교할 수 없어요."
        : validTexts === 0
          ? "실사용 글 쪽 유효 근거가 0건이라 영상과 글을 비교할 수 없어요."
          : null;
  if (reason) return { insufficient: { device, reason, validDocs: valid.length, validVideos, validTexts, byChannel, runs } };

  const flat = flatten(valid);
  const vid = flat.filter((m) => m.doc.medium === "video");
  const txt = flat.filter((m) => m.doc.medium === "text");
  const muV = PRIOR_VIDEO;
  const muT = PRIOR_TEXT;
  const axisScores: AxisScore[] = axes.map((a) => {
    const v = tally(vid.filter((m) => m.axis === a.key));
    const t = tally(txt.filter((m) => m.axis === a.key));
    const videoScore = round(bayes(v, muV));
    const textScore = round(bayes(t, muT));
    return { key: a.key, label: a.label, videoScore, textScore, delta: videoScore - textScore, videoN: v.n, textN: t.n };
  });
  const videoComposite = composite(axisScores.map((s) => ({ s: s.videoScore, n: s.videoN })));
  const textComposite = composite(axisScores.map((s) => ({ s: s.textScore, n: s.textN })));
  // axes with evidence on only one side carry no measured gap
  const both = axisScores.filter((s) => s.videoN > 0 && s.textN > 0);
  const gapBase = both.length ? both : axisScores;
  const gapW = gapBase.map((s) => Math.min(s.videoN, s.textN) + 1);
  const compositeGapScore = round(sum(gapBase.map((s, i) => Math.abs(s.delta) * gapW[i])) / sum(gapW));
  const maxGapAxis = [...gapBase].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.videoN + b.textN - (a.videoN + a.textN))[0];

  const kr = flat.filter((m) => m.doc.region === "kr");
  const gl = flat.filter((m) => m.doc.region === "global");
  const krScore = regionalScore(kr);
  const globalScore = regionalScore(gl);
  const diff = krScore - globalScore;
  const axisRegion = axes
    .map((a) => ({
      a,
      d: regionalScore(kr.filter((m) => m.axis === a.key)) - regionalScore(gl.filter((m) => m.axis === a.key)),
      n: Math.min(kr.filter((m) => m.axis === a.key).length, gl.filter((m) => m.axis === a.key).length),
    }))
    .filter((x) => x.n > 0)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
  const cause =
    Math.abs(diff) < 5
      ? "국내외 평가가 거의 같아요"
      : axisRegion
        ? `${diff < 0 ? "국내" : "해외"}가 ${josa(axisRegion.a.label, "을/를")} 더 박하게 봐요`
        : `${diff < 0 ? "국내" : "해외"} 평가가 전반적으로 더 박해요`;

  const platforms: PlatformShare[] = (Object.keys(CHANNEL_LABEL) as Channel[])
    .map((ch) => {
      const ds = valid.filter((d) => d.channel === ch);
      let pos = 0, neg = 0, neu = 0;
      for (const d of ds) {
        const t = tally(d.mentions.map((m) => ({ ...m, doc: d })));
        if (t.pos - t.neg > 0.25) pos++;
        else if (t.neg - t.pos > 0.25) neg++;
        else neu++;
      }
      return { channel: ch, label: CHANNEL_LABEL[ch], docs: ds.length, share: 0, pos, neu, neg };
    })
    .filter((p) => p.docs > 0);
  const totalDocs = sum(platforms.map((p) => p.docs));
  for (const p of platforms) p.share = Math.round((p.docs / totalDocs) * 1000) / 10;

  const axisLabel = Object.fromEntries(axes.map((a) => [a.key, a.label]));
  const timestamps: TimestampLink[] = videos
    .flatMap((v) =>
      v.chapters.map((c) => ({
        videoId: v.videoId,
        channelName: v.channelName,
        sec: c.sec,
        label: c.kind === "cons" ? "단점 구간" : c.kind === "verdict" ? "총평 구간" : `${axisLabel[c.axis ?? ""] ?? "주요"} 구간`,
        url: `https://www.youtube.com/watch?v=${v.videoId}&t=${c.sec}s`,
        rank: c.kind === "cons" ? 0 : c.kind === "verdict" ? 1 : 2,
      })),
    )
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 10)
    .map((t) => ({ videoId: t.videoId, channelName: t.channelName, sec: t.sec, label: t.label, url: t.url }));

  const textDocs = valid.filter((d) => d.medium === "text").length;
  const snapshot: Snapshot = {
    schemaVersion: 1,
    slug: device.slug,
    device,
    axes: axes.map((a) => ({ key: a.key, label: a.label })),
    harvestedAt: new Date().toISOString(),
    durationMs,
    counts: {
      videos: valid.filter((d) => d.medium === "video").length,
      textDocs,
      totalMentions: flat.length,
      byChannel,
    },
    axisScores,
    videoComposite,
    textComposite,
    compositeGapScore,
    maxGapAxis,
    badges: badgesOf(videoComposite, textComposite, compositeGapScore, diff, maxGapAxis.delta),
    verdict: verdictOf(maxGapAxis, videoComposite, textComposite, axisScores),
    regional: {
      krScore,
      globalScore,
      diff,
      krN: kr.length,
      globalN: gl.length,
      cause,
      krComplaints: topTerms(kr, 4),
      globalComplaints: topTerms(gl, 4),
    },
    platforms,
    timestamps,
    testimonies: buildTestimonies(flat, axisLabel),
    runs,
  };
  return { snapshot };
}
