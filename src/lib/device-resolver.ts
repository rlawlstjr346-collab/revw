import { AXES } from "./axes";
import type { AxisDef, Domain, ResolvedDevice } from "./types";

/** Hangul / Latin brand / line-up transliteration dictionary (longest key first at use time). */
const TERMS: [string, string][] = [
  ["틴에이지 엔지니어링", "Teenage Engineering"],
  ["틴에이지엔지니어링", "Teenage Engineering"],
  ["후지필름", "Fujifilm"], ["후지", "Fujifilm"], ["소니", "Sony"], ["애플", "Apple"], ["리코", "Ricoh"],
  ["로지텍", "Logitech"], ["다이슨", "Dyson"], ["삼성", "Samsung"], ["엘지", "LG"], ["보스", "Bose"],
  ["젠하이저", "Sennheiser"], ["캐논", "Canon"], ["니콘", "Nikon"], ["라이카", "Leica"], ["키크론", "Keychron"],
  ["레이저", "Razer"], ["닌텐도", "Nintendo"], ["레노버", "Lenovo"], ["씽크패드", "ThinkPad"], ["델", "Dell"],
  ["에이수스", "ASUS"], ["아수스", "ASUS"], ["밸브", "Valve"], ["구글", "Google"], ["픽셀", "Pixel"],
  ["프레임워크", "Framework"], ["해피해킹", "HHKB"], ["리얼포스", "Realforce"], ["오디오테크니카", "Audio-Technica"],
  ["뱅앤올룹슨", "Bang & Olufsen"], ["마샬", "Marshall"], ["샤오미", "Xiaomi"], ["고프로", "GoPro"], ["디제이아이", "DJI"],
  ["맥북프로", "MacBook Pro"], ["맥북 프로", "MacBook Pro"], ["맥북에어", "MacBook Air"], ["맥북 에어", "MacBook Air"],
  ["맥북", "MacBook"], ["맥미니", "Mac mini"], ["맥 미니", "Mac mini"], ["맥스튜디오", "Mac Studio"], ["아이맥", "iMac"],
  ["에어팟", "AirPods"], ["아이폰", "iPhone"], ["아이패드", "iPad"], ["갤럭시", "Galaxy"], ["버즈", "Buds"],
  ["스팀덱", "Steam Deck"], ["스팀 덱", "Steam Deck"], ["스위치", "Switch"], ["그램", "gram"], ["울트라기어", "UltraGear"],
  ["에어스트레이트", "Airstrait"], ["에어랩", "Airwrap"], ["슈퍼소닉", "Supersonic"], ["청소기", "vacuum"],
  ["헤드폰", "headphones"], ["이어폰", "earbuds"], ["키보드", "keyboard"], ["마우스", "mouse"], ["모니터", "monitor"],
  ["카메라", "camera"], ["노트북", "laptop"], ["프로", "Pro"], ["에어", "Air"], ["맥스", "Max"], ["미니", "mini"],
  ["울트라", "Ultra"], ["플러스", "Plus"], ["마스터", "Master"], ["하이브리드", "Hybrid"],
];

interface CatalogEntry {
  ko: string;
  en: string;
  queryEn?: string;
  domain: Domain;
  aliases: string[];
  groups: string[][];
}

/** Known line-ups: transliteration + abbreviation dictionary used for resolution and autocomplete. */
export const CATALOG: CatalogEntry[] = [
  { ko: "소니 WH-1000XM5", en: "Sony WH-1000XM5", domain: "audio", aliases: ["xm5", "1000xm5", "wh1000xm5", "소니xm5", "엑스엠5"], groups: [["1000xm5", "xm5"]] },
  { ko: "소니 WH-1000XM6", en: "Sony WH-1000XM6", domain: "audio", aliases: ["xm6", "1000xm6", "wh1000xm6", "소니xm6"], groups: [["1000xm6", "xm6"]] },
  { ko: "소니 WH-1000XM4", en: "Sony WH-1000XM4", domain: "audio", aliases: ["xm4", "1000xm4", "wh1000xm4", "소니xm4"], groups: [["1000xm4", "xm4"]] },
  { ko: "소니 WF-1000XM5", en: "Sony WF-1000XM5", domain: "audio", aliases: ["wf1000xm5", "wfxm5", "소니wf"], groups: [["wf1000xm5"]] },
  { ko: "에어팟 맥스", en: "AirPods Max", queryEn: "AirPods Max", domain: "audio", aliases: ["airpodsmax", "에어팟맥스", "에맥"], groups: [["airpodsmax", "에어팟맥스"]] },
  { ko: "에어팟 프로 2", en: "AirPods Pro 2", domain: "audio", aliases: ["airpodspro2", "에어팟프로2", "에팟프로2"], groups: [["airpodspro2", "에어팟프로2"]] },
  { ko: "보스 QC 울트라 헤드폰", en: "Bose QuietComfort Ultra Headphones", queryEn: "Bose QC Ultra Headphones", domain: "audio", aliases: ["qcultra", "보스qc울트라", "quietcomfortultra"], groups: [["qcultra", "quietcomfortultra", "qc울트라"]] },
  { ko: "틴에이지 엔지니어링 EP-133", en: "Teenage Engineering EP-133 K.O. II", queryEn: "Teenage Engineering EP-133", domain: "audio", aliases: ["ep133", "ko2", "koii", "teenageengineeringep133"], groups: [["ep133", "ko2", "koii"]] },
  { ko: "맥북 프로 M4", en: "MacBook Pro M4", domain: "laptop_pc", aliases: ["맥북프로m4", "mbpm4", "macbookprom4", "맥프m4"], groups: [["맥북프로", "macbookpro", "mbp"], ["m4"]] },
  { ko: "맥북 에어 M4", en: "MacBook Air M4", domain: "laptop_pc", aliases: ["맥북에어m4", "mbam4", "macbookairm4"], groups: [["맥북에어", "macbookair"], ["m4"]] },
  { ko: "맥 미니 M4", en: "Mac mini M4", domain: "laptop_pc", aliases: ["맥미니m4", "macminim4"], groups: [["맥미니", "macmini"], ["m4"]] },
  { ko: "프레임워크 랩탑 13", en: "Framework Laptop 13", domain: "laptop_pc", aliases: ["framework13", "프레임워크13", "frameworklaptop"], groups: [["framework"], ["13"]] },
  { ko: "리코 GR IIIx", en: "Ricoh GR IIIx", domain: "camera", aliases: ["gr3x", "griiix", "리코gr3x", "지알3x", "gr3엑스"], groups: [["griiix", "gr3x"]] },
  { ko: "리코 GR III", en: "Ricoh GR III", domain: "camera", aliases: ["gr3", "griii", "리코gr3"], groups: [["griii", "gr3"]] },
  { ko: "후지필름 X100VI", en: "Fujifilm X100VI", domain: "camera", aliases: ["x100vi", "x100v6", "엑스백육", "후지x100vi"], groups: [["x100vi", "x100v6"]] },
  { ko: "소니 A7C II", en: "Sony A7C II", domain: "camera", aliases: ["a7c2", "a7cii", "a7c ii"], groups: [["a7c2", "a7cii", "a7cm2"]] },
  { ko: "로지텍 MX Master 3S", en: "Logitech MX Master 3S", domain: "peripherals", aliases: ["mxmaster3s", "mx마스터3s", "엠엑스마스터3s", "mx3s"], groups: [["mxmaster3s", "mx마스터3s"]] },
  { ko: "해피해킹 HHKB", en: "HHKB Professional", queryEn: "HHKB Professional keyboard", domain: "peripherals", aliases: ["hhkb", "해피해킹", "happyhacking", "해킹키보드"], groups: [["hhkb", "해피해킹", "happyhacking"]] },
  { ko: "키크론 Q1 Pro", en: "Keychron Q1 Pro", domain: "peripherals", aliases: ["q1pro", "키크론q1"], groups: [["q1pro"]] },
  { ko: "스팀덱 OLED", en: "Steam Deck OLED", domain: "mobile_handheld", aliases: ["steamdeckoled", "스팀덱oled", "스덱oled", "스덱"], groups: [["steamdeck", "스팀덱"], ["oled"]] },
  { ko: "닌텐도 스위치 2", en: "Nintendo Switch 2", domain: "mobile_handheld", aliases: ["switch2", "스위치2", "닌텐도스위치2"], groups: [["switch2", "스위치2"]] },
  { ko: "아이폰 16 프로", en: "iPhone 16 Pro", domain: "mobile_handheld", aliases: ["iphone16pro", "아이폰16프로", "16프로"], groups: [["iphone16pro", "아이폰16프로"]] },
  { ko: "갤럭시 S25 울트라", en: "Galaxy S25 Ultra", queryEn: "Samsung Galaxy S25 Ultra", domain: "mobile_handheld", aliases: ["s25ultra", "s25울트라", "갤s25울트라"], groups: [["s25ultra", "s25울트라"]] },
  { ko: "LG 울트라기어 OLED 27", en: "LG UltraGear OLED 27GS95QE", queryEn: "LG 27GS95QE", domain: "display", aliases: ["27gs95qe", "울트라기어oled"], groups: [["27gs95qe", "울트라기어oled", "ultragearoled"]] },
  { ko: "다이슨 에어스트레이트", en: "Dyson Airstrait", domain: "general_gear", aliases: ["airstrait", "에어스트레이트", "다이슨스트레이트너"], groups: [["airstrait", "에어스트레이트"]] },
  { ko: "다이슨 에어랩", en: "Dyson Airwrap", domain: "general_gear", aliases: ["airwrap", "에어랩"], groups: [["airwrap", "에어랩"]] },
];

const DOMAIN_SIGNATURES: [Domain, RegExp][] = [
  ["audio", /헤드폰|이어폰|버즈|에어팟|스피커|샘플러|신디|앰프|dac|wh-|wf-|xm\d|headphone|earbud|earphone|speaker|sampler|synth|airpods|buds|ep-?\d{3}|op-1|qc ?ultra|sennheiser|audio-technica/i],
  ["laptop_pc", /맥북|노트북|그램|씽크패드|맥미니|데스크탑|macbook|laptop|thinkpad|mac mini|mac studio|imac|desktop|framework laptop|zenbook|xps/i],
  ["camera", /카메라|리코|후지필름|캐논|니콘|라이카|렌즈|고프로|camera|ricoh|fujifilm|x100|canon|nikon|leica|lens|gopro|\bgr ?i{1,3}x?\b|a7c|eos|osmo/i],
  ["peripherals", /키보드|마우스|트랙볼|패드|키크론|해피해킹|리얼포스|keyboard|mouse|trackball|keychron|hhkb|realforce|mx master|mx keys/i],
  ["mobile_handheld", /아이폰|갤럭시|스팀덱|스위치|아이패드|태블릿|폰|핸드헬드|iphone|galaxy|steam deck|switch|ipad|tablet|phone|handheld|rog ally|pixel/i],
  ["display", /모니터|디스플레이|울트라기어|티비|tv|monitor|display|oled 27|ultragear|odyssey/i],
];

export function norm(s: string): string {
  return s.toLowerCase().normalize("NFC").replace(/[^0-9a-z가-힣ㄱ-ㅎ]+/g, "");
}

const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
export function chosung(s: string): string {
  let out = "";
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    out += c >= 0xac00 && c <= 0xd7a3 ? CHO[Math.floor((c - 0xac00) / 588)] : ch;
  }
  return out;
}
export const isChosungOnly = (s: string) => /^[ㄱ-ㅎ]+$/.test(norm(s));

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function slugify(en: string): string {
  return en.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const SORTED_TERMS = [...TERMS].sort((a, b) => b[0].length - a[0].length);
const BRAND_STRIP = /^(소니|애플|리코|로지텍|다이슨|후지필름|후지|삼성|sony|apple|ricoh|logitech|dyson|fujifilm|samsung)/;

function keysOf(e: CatalogEntry): string[] {
  return [norm(e.ko), norm(e.en), ...e.aliases.map(norm)];
}

function entryToDevice(e: CatalogEntry): ResolvedDevice {
  const queryEn = e.queryEn ?? e.en;
  return {
    canonicalNameKo: e.ko,
    canonicalNameEn: e.en,
    queryKo: e.ko,
    queryEn,
    slug: slugify(e.en),
    domain: e.domain,
    matchGroups: e.groups,
    fromCatalog: true,
  };
}

/** Ranked catalog candidates for a raw query (exact / alias / chosung / prefix / typo-tolerant). */
export function matchCatalog(raw: string): { entry: CatalogEntry; score: number }[] {
  const q = norm(raw);
  if (!q) return [];
  const stripped = q.replace(BRAND_STRIP, "");
  const cho = isChosungOnly(raw);
  const out: { entry: CatalogEntry; score: number }[] = [];
  for (const e of CATALOG) {
    const keys = keysOf(e);
    let score = 0;
    if (cho) {
      const c = norm(chosung(e.ko));
      if (c === q) score = 90;
      else if (c.startsWith(q)) score = 70 + q.length;
    } else {
      for (const k of keys) {
        if (k === q || (stripped.length >= 2 && k === stripped)) score = Math.max(score, 100);
        else if (k.startsWith(q) && q.length >= 2) score = Math.max(score, 60 + q.length);
        else if (q.includes(k) && k.length >= 3) score = Math.max(score, 50 + k.length);
        else if (k.includes(q) && q.length >= 3) score = Math.max(score, 40 + q.length);
        else if (q.length >= 5 && Math.abs(k.length - q.length) <= 2) {
          const d = levenshtein(q, k);
          if (d <= 2) score = Math.max(score, 55 - d * 5);
        }
      }
    }
    if (score > 0) out.push({ entry: e, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

export function detectDomain(text: string): Domain {
  for (const [d, re] of DOMAIN_SIGNATURES) if (re.test(text)) return d;
  return "general_gear";
}

export function axesFor(domain: Domain): AxisDef[] {
  return AXES[domain];
}

function transliterate(raw: string): { en: string; ko: string } {
  let en = raw.trim().replace(/\s+/g, " ");
  for (const [ko, latin] of SORTED_TERMS) en = en.split(ko).join(` ${latin} `);
  en = en.replace(/\s+/g, " ").trim();
  // uppercase model codes (tokens with digits), keep words
  en = en
    .split(" ")
    .map((t) => (/\d/.test(t) && /[a-z]/i.test(t) ? t.toUpperCase() : t))
    .join(" ");
  let ko = raw.trim().replace(/\s+/g, " ");
  for (const [k, latin] of SORTED_TERMS) {
    if (/^[A-Z]/.test(latin) && latin.length > 2) ko = ko.replace(new RegExp(`\\b${latin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), k);
  }
  return { en, ko };
}

function groupsFromQuery(ko: string, en: string): string[][] {
  const groups: string[][] = [];
  const enTokens = en.split(/\s+/).filter(Boolean);
  const coded = enTokens.filter((t) => /\d/.test(t));
  for (const t of coded) groups.push([norm(t)]);
  if (!groups.length) {
    const latinWords = enTokens.filter((t) => /^[a-z]/i.test(t) && t.length >= 3);
    const last = latinWords[latinWords.length - 1];
    const koWords = ko.split(/\s+/).filter((t) => /[가-힣]/.test(t));
    const koLast = koWords[koWords.length - 1];
    const g = [last && norm(last), koLast && norm(koLast)].filter(Boolean) as string[];
    if (g.length) groups.push(g);
  }
  return groups.length ? groups : [[norm(en || ko)]];
}

/** Resolve any ko/en/mixed/abbreviated/chosung input into a canonical device. */
export function resolveDevice(raw: string): ResolvedDevice {
  const hit = matchCatalog(raw)[0];
  if (hit && hit.score >= 50) return entryToDevice(hit.entry);
  const { en, ko } = transliterate(raw);
  const hasHangul = /[가-힣]/.test(en);
  const canonicalNameEn = en;
  const domain = detectDomain(`${raw} ${en}`);
  return {
    canonicalNameKo: ko,
    canonicalNameEn,
    queryKo: ko,
    queryEn: hasHangul ? en : en,
    slug: slugify(hasHangul ? `${en}` : en) || slugify(norm(raw)) || "device",
    domain,
    matchGroups: groupsFromQuery(ko, en),
    fromCatalog: false,
  };
}

/**
 * Co-occurrence refinement: when the English name still holds Hangul (unknown model word),
 * pick the Latin n-gram that most often follows the brand in real search-result titles.
 * Titles are only read in memory here.
 */
export function refineWithTitles(device: ResolvedDevice, titles: string[]): ResolvedDevice {
  if (device.fromCatalog || !/[가-힣]/.test(device.canonicalNameEn)) return device;
  const latinPart = device.canonicalNameEn.replace(/[가-힣]+/g, " ").replace(/\s+/g, " ").trim();
  const brand = latinPart.split(" ")[0]?.toLowerCase();
  const counts = new Map<string, number>();
  for (const t of titles) {
    const words = t.match(/[A-Za-z][A-Za-z0-9.+\-]*/g) ?? [];
    const lower = words.map((w) => w.toLowerCase());
    const seen = new Set<string>();
    lower.forEach((w, i) => {
      if (brand && w !== brand) return;
      for (let n = 1; n <= 2; n++) {
        const gram = words.slice(i + 1, i + 1 + n);
        if (gram.length !== n) continue;
        if (gram.some((g) => /^(review|reviews|vs|the|new|is|a|for|and|in|of|after|my)$/i.test(g))) continue;
        const key = gram.join(" ");
        if (!seen.has(key.toLowerCase())) {
          seen.add(key.toLowerCase());
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
    });
  }
  const best = [...counts.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0];
  if (!best) return device;
  const model = best[0];
  const en = `${latinPart ? latinPart.split(" ")[0] + " " : ""}${model}`.trim();
  const koModel = device.canonicalNameKo.split(" ").filter((w) => /[가-힣]/.test(w)).pop();
  return {
    ...device,
    canonicalNameEn: en,
    queryEn: en,
    slug: slugify(en),
    domain: device.domain === "general_gear" ? detectDomain(`${device.queryKo} ${en}`) : device.domain,
    matchGroups: [[norm(model.split(" ")[0]), ...(koModel ? [norm(koModel)] : [])]],
  };
}

/** Does normalized document text satisfy every OR-group? */
export function isRelevant(text: string, groups: string[][]): boolean {
  const t = norm(text);
  return groups.every((g) => g.some((k) => t.includes(k)));
}
