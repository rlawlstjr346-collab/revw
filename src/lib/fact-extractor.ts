/** bump when lexicons change so cached fact records are re-derived */
export const EXTRACTOR_VERSION = 4;

import type { AxisDef, Mention, Medium, Polarity } from "./types";

/** [matcher, Korean issue label] — order matters, first match wins */
const NEG: [RegExp, string][] = [
  [/끈적|sticky|gummy/i, "코팅 끈적임"],
  [/갈라|크랙|금이 가|crack/i, "갈라짐"],
  [/벗겨|까짐|peel|flak/i, "벗겨짐"],
  [/끊김|끊기|끊어|disconnect|drop(?:s|ped|ping)? (?:out|connection)|cuts? out/i, "연결 끊김"],
  [/먼지|dust/i, "먼지 유입"],
  [/번인|burn-?in/i, "번인"],
  [/드리프트|drift/i, "스틱 쏠림"],
  [/더블\s?클릭|double[- ]?click/i, "더블클릭 증상"],
  [/삐걱|creak|squeak/i, "삐걱임"],
  [/고장|망가|파손|broke|broken|died|stopped working|fail(?:ed|ure|s)?\b/i, "고장"],
  [/불량|defect|faulty|\bdoa\b/i, "초기 불량"],
  [/수리|a\/s|as센터|as 받|교환|반품|repair|\brma\b|warranty|replace(?:d|ment)/i, "수리·교환 경험"],
  [/발열|뜨겁|뜨거|열이|overheat|runs? hot|gets? hot|too hot|throttl/i, "발열"],
  [/소음|시끄|팬 소리|코일|whine|loud|noisy/i, "소음"],
  [/압박|아프|아파|두통|clamp|hurts?|pain|headache|uncomfortable|discomfort/i, "착용 압박"],
  [/무겁|무게감이 부담|heavy|hefty/i, "무게 부담"],
  [/땀|열감|sweat|hot ears|warm ears/i, "열감·땀"],
  [/비싸|가격이 부담|overpriced|expensive|pricey/i, "가격 부담"],
  [/느리|버벅|렉|지연|딜레이|slow|lag|stutter|latency|sluggish/i, "반응 지연"],
  [/버그|오류|튕|crash|bug|glitch|buggy/i, "소프트웨어 버그"],
  [/짧|빨리 닳|빨리 단|방전|drains?|short battery|poor battery/i, "짧은 사용시간"],
  [/바람 소리|wind noise/i, "바람 소리 유입"],
  [/노이즈(?!\s?캔슬)|잡음|화이트 ?노이즈|hiss|static noise/i, "잡음"],
  [/약하|부족|아쉽|아쉬운|별로|실망|불편|단점|문제|weak|lacking|mediocre|disappoint|annoying|issue|problem|worse|downside|\bcons?\b|poor|bad\b|meh|not great|not good/i, "아쉬움"],
];

const POS: [RegExp, string][] = [
  [/선명|쨍|crisp|sharp/i, "선명함"],
  [/편안|편하|가볍|comfortable|comfy|light ?weight|lightweight/i, "편안함"],
  [/조용|정숙|quiet|silent/i, "정숙성"],
  [/오래 가|오래가|하루 종일|넉넉|all[- ]day|lasts? (?:all|forever|long)|great battery|battery life is (?:great|excellent|amazing)/i, "넉넉한 사용시간"],
  [/튼튼|견고|탄탄|짱짱|sturdy|solid|robust|well[- ]built|durable/i, "견고함"],
  [/빠르|빠릿|쾌적|fast|snappy|quick|smooth|responsive/i, "빠른 속도"],
  [/차음|조용해|막아|blocks?|cancels? (?:out )?(?:noise|everything)/i, "차음 성능"],
  [/풍부|웅장|깊은|rich|warm|punchy|detailed|balanced/i, "풍부한 표현력"],
  [/휴대|주머니|compact|pocketable|portable/i, "휴대성"],
  [/정확|accurate|reliable|consistent/i, "신뢰도"],
  [/가성비|값어치|worth (?:it|the)|great value|good value/i, "가격 대비 가치"],
  [/좋|만족|훌륭|최고|추천|완벽|강력|탁월|great|excellent|amazing|love|best|impressive|fantastic|perfect|awesome|superb|good\b|recommend/i, "만족도"],
];

const NEGATION_KO = /(안\s?좋|않|못\s?하|없)/;
const NEGATION_EN = /\b(not|never|no longer|isn't|wasn't|doesn't|don't|didn't|aren't|hardly)\b/i;

const LONG_TERM = /(\d+\s*(개월|달|년))|롱텀|장기|고질병|파손|수리|a\/s|as센터|끈적|먼지|after (?:a|one|two|three|\d+) (?:years?|months?)|\d+\s*(?:months?|years?) (?:later|in|of use|now)|long[- ]term|warranty|\brma\b|repair/i;
const CONS_MARK = /단점|총평|결론|아쉬운 점|verdict|conclusion|downside|\bcons\b|final thoughts|should you buy/i;

export function hasLongTerm(text: string): boolean {
  return LONG_TERM.test(text);
}

function duration(s: string): string | undefined {
  const ko = s.match(/(?<![\d.])(\d{1,2})\s*(개월|달|년|주)(?!\s*(?:식|형|산|도|생))/);
  if (ko && !(ko[2] === "년" && Number(ko[1]) > 10)) return `${ko[1]}${ko[2] === "달" ? "개월" : ko[2]}`;
  const en = s.match(/\b(\d{1,2}|a|one|two|three|six)\s+(years?|months?|weeks?)\b/i);
  if (en) {
    const n: Record<string, string> = { a: "1", one: "1", two: "2", three: "3", six: "6" };
    const num = n[en[1].toLowerCase()] ?? en[1];
    const unit = en[2].toLowerCase().startsWith("year") ? "년" : en[2].toLowerCase().startsWith("month") ? "개월" : "주";
    return `${num}${unit}`;
  }
  return undefined;
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+|(?<=[다요죠음함])\s+(?=[가-힣A-Za-z])|\s[|·•]\s/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6 && s.length <= 600);
}

/** search-intent meta words ("장단점 정리", "pros and cons") are headings, not opinions */
const META = /장단점|장점과 단점|장점 ?(?:및|·|,) ?단점|단점(?:을|도|까지|과)? ?(?:정리|총정리|위주|알아|살펴|포함|비교)|실사용 단점|후기 ?단점|pros (?:and|&) cons|cons (?:and|&) pros|review/gi;

function polarityOf(raw: string): { p: Polarity; term: string } | null {
  const s = raw.replace(META, " ");
  const neg = NEG.find(([re]) => re.test(s));
  const pos = POS.find(([re]) => re.test(s));
  if (pos && !neg) {
    const negated = NEGATION_KO.test(s) || NEGATION_EN.test(s);
    return negated ? { p: -1, term: "아쉬움" } : { p: 1, term: pos[1] };
  }
  if (neg && !pos) return { p: -1, term: neg[1] };
  if (neg && pos) {
    // mixed sentence: a specific complaint beats a generic praise word
    return neg[1] !== "아쉬움" ? { p: -1, term: neg[1] } : pos[1] !== "만족도" ? { p: 1, term: pos[1] } : { p: -1, term: neg[1] };
  }
  return null;
}

const reCache = new Map<string, RegExp>();
/** short ASCII keys ("eq", "fan", "hot") must match whole words; Hangul / long keys match as substrings */
export function keyHit(lower: string, k: string): boolean {
  if (k.length > 4 || /[^\x00-\x7f]/.test(k)) return lower.includes(k);
  let re = reCache.get(k);
  if (!re) {
    re = new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}($|[^a-z0-9])`);
    reCache.set(k, re);
  }
  return re.test(lower);
}

export interface ExtractCtx {
  medium: Medium;
  longTerm?: boolean;
  /** document came from a defect-seeking query ("1년 후기 단점"): generic gripes are down-weighted */
  defectQuery?: boolean;
  sponsored?: boolean;
  tSec?: number;
  inConsChapter?: boolean;
}

/**
 * In-memory fact extraction. Returns only axis / polarity / lexicon labels / numbers —
 * the input text is not retained anywhere.
 */
export function extractMentions(text: string, axes: AxisDef[], ctx: ExtractCtx): Mention[] {
  const out: Mention[] = [];
  for (const s of splitSentences(text)) {
    const lower = s.toLowerCase();
    const axis = axes.find((a) => a.keys.some((k) => keyHit(lower, k)));
    if (!axis) continue;
    const pol = polarityOf(s);
    if (!pol) continue;
    let w = 1;
    if (ctx.medium === "video") {
      if (ctx.inConsChapter || CONS_MARK.test(s)) w *= 1.5;
      if (ctx.sponsored) w *= 0.85;
    } else {
      // long-term weight lands only on the concrete issue the sentence names, never on every axis of the post
      const specific = pol.term !== "아쉬움" && pol.term !== "만족도";
      if (specific && LONG_TERM.test(s)) w *= 1.65;
      else if (specific && pol.p === -1 && ctx.longTerm) w *= 1.25;
      if (ctx.defectQuery && pol.p === -1 && !specific) w *= 0.5;
    }
    const part = axis.parts.find(([, ...m]) => m.some((k) => keyHit(lower, k)))?.[0];
    const hrs = axis.key === "battery" ? s.match(/(\d{1,3})\s*(?:시간|hours?|hrs?)\b/i) : null;
    const hours = hrs ? Number(hrs[1]) : undefined;
    out.push({
      axis: axis.key,
      polarity: pol.p,
      weight: Math.round(w * 1000) / 1000,
      term: pol.term,
      ...(part ? { part } : {}),
      ...(duration(s) ? { duration: duration(s) } : {}),
      ...(hours && hours > 0 && hours < 200 ? { hours } : {}),
      ...(ctx.tSec !== undefined ? { tSec: ctx.tSec } : {}),
    });
  }
  return out;
}

const SPONSOR = /sponsor|paid promotion|유료\s?광고|협찬|제품을 제공|제공받아|provided (?:this|by)|sent (?:me|us) (?:this|the)|in partnership with/i;
export const isSponsored = (text: string) => SPONSOR.test(text);
