import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { composeSentence, josa, normTerm } from "@/lib/cleanroom-compiler";
import { chosung, matchCatalog, resolveDevice } from "@/lib/device-resolver";
import { extractMentions } from "@/lib/fact-extractor";
import { AXES } from "@/lib/axes";
import { harvestDevice } from "@/lib/pipeline";
import type { Manifest, Snapshot, StreamEvent } from "@/lib/types";

const ROOT = path.resolve(__dirname, "..");
const SNAP_DIR = path.join(ROOT, "src/data/snapshots");
const BOOTSTRAPPED = [
  "sony-wh-1000xm5",
  "macbook-pro-m4",
  "ricoh-gr-iiix",
  "logitech-mx-master-3s",
  "airpods-max",
  "hhkb-professional",
  "steam-deck-oled",
  "fujifilm-x100vi",
];
const TESTIMONY_END = /(라고|다고) 했어요\.$/;
const FORBIDDEN = ["준비 중", "샘플 데이터", "Coming Soon"];
const EMOJI = /\p{Extended_Pictographic}/u;

const load = (slug: string) => JSON.parse(readFileSync(path.join(SNAP_DIR, `${slug}.json`), "utf8")) as Snapshot;

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|json|css|mjs)$/.test(f)) out.push(p);
  }
  return out;
}

function collectUrls(o: unknown, acc: string[] = []): string[] {
  if (Array.isArray(o)) o.forEach((x) => collectUrls(x, acc));
  else if (o && typeof o === "object")
    for (const [k, v] of Object.entries(o)) {
      if (k === "url" && typeof v === "string") acc.push(v);
      else collectUrls(v, acc);
    }
  return acc;
}

describe("bootstrapped real snapshots", () => {
  const manifest = JSON.parse(readFileSync(path.join(ROOT, "src/data/manifest.json"), "utf8")) as Manifest;

  it("manifest lists all 8 bootstrapped devices", () => {
    const slugs = manifest.devices.map((d) => d.slug);
    for (const s of BOOTSTRAPPED) expect(slugs).toContain(s);
  });

  for (const slug of BOOTSTRAPPED) {
    describe(slug, () => {
      const s = load(slug);

      it("has a complete schema", () => {
        expect(s.schemaVersion).toBe(1);
        expect(s.slug).toBe(slug);
        expect(s.device.canonicalNameKo.length).toBeGreaterThan(0);
        expect(s.device.canonicalNameEn.length).toBeGreaterThan(0);
        expect(Number.isNaN(Date.parse(s.harvestedAt))).toBe(false);
        expect(s.axes).toHaveLength(6);
        expect(s.axisScores).toHaveLength(6);
        expect(s.counts.totalMentions).toBeGreaterThanOrEqual(5);
        expect(s.counts.videos + s.counts.textDocs).toBeGreaterThanOrEqual(3);
        // both sides must carry real evidence — no prior-filled side
        expect(s.counts.videos).toBeGreaterThan(0);
        expect(s.counts.textDocs).toBeGreaterThan(0);
        expect(s.runs.find((r) => r.channel === "youtube")?.ok).toBe(true);
        expect(s.maxGapAxis.videoN).toBeGreaterThan(0);
        expect(s.maxGapAxis.textN).toBeGreaterThan(0);
        expect(s.platforms.length).toBeGreaterThan(0);
        expect(s.testimonies.length).toBeGreaterThanOrEqual(8);
        expect(s.testimonies.length).toBeLessThanOrEqual(14);
      });

      it("keeps every score inside 0–100 and delta consistent", () => {
        for (const a of s.axisScores) {
          for (const v of [a.videoScore, a.textScore]) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(100);
          }
          expect(a.delta).toBe(a.videoScore - a.textScore);
        }
        for (const v of [s.videoComposite, s.textComposite, s.compositeGapScore, s.regional.krScore, s.regional.globalScore]) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(100);
        }
      });

      it("uses the consumer score scale (32–95, neutral priors 80 / 74)", () => {
        for (const a of s.axisScores) {
          for (const v of [a.videoScore, a.textScore]) {
            expect(v).toBeGreaterThanOrEqual(32);
            expect(v).toBeLessThanOrEqual(95);
          }
          // no evidence on a side → exactly the neutral prior on the display scale
          if (a.videoN === 0) expect(a.videoScore).toBe(Math.round(32 + 63 * 0.8));
          if (a.textN === 0) expect(a.textScore).toBe(Math.round(32 + 63 * 0.74));
        }
      });

      it("never shows a verified badge next to an alert-level gap", () => {
        if (s.badges.includes("VERIFIED_GEM")) expect(Math.abs(s.maxGapAxis.delta)).toBeLessThan(15);
      });

      it("does not let thin axes collapse or carry a gap", () => {
        for (const a of s.axisScores) {
          // 1–2 mentions on a side cannot push that side below 30 (m=5, prior band 62–76)
          if (a.videoN > 0 && a.videoN <= 2) expect(a.videoScore).toBeGreaterThanOrEqual(55);
          if (a.textN > 0 && a.textN <= 2) expect(a.textScore).toBeGreaterThanOrEqual(55);
        }
        expect(s.maxGapAxis.videoN * s.maxGapAxis.textN).toBeGreaterThan(0);
      });

      it("renders every testimony as indirect speech with real sources", () => {
        for (const t of s.testimonies) {
          expect(t.text).toMatch(TESTIMONY_END);
          expect(t.text).not.toMatch(/&[a-z#0-9]+;|을를|이가|은는|\s{2}/);
          // clean-room: no copied foreign sentence (5+ consecutive Latin words)
          expect(t.text).not.toMatch(/(?:[A-Za-z]+\s+){4}[A-Za-z]+/);
          expect(t.sources.length).toBeGreaterThan(0);
          expect(t.mentionCount).toBeGreaterThan(0);
        }
      });

      it("has only valid https URLs (no '#', no empty)", () => {
        const urls = collectUrls(s);
        expect(urls.length).toBeGreaterThan(0);
        for (const u of urls) {
          expect(u).toMatch(/^https:\/\/[^\s#]+$/);
          expect(() => new URL(u)).not.toThrow();
        }
      });

      it("stores no raw source wording fields", () => {
        const raw = JSON.stringify(s);
        expect(raw).not.toMatch(/"(title|snippet|body|content|blurb|description|comment_text)"\s*:/);
      });
    });
  }
});

describe("no placeholder copy or default emoji anywhere", () => {
  const files = [...walk(path.join(ROOT, "src")), path.join(ROOT, "scripts/bootstrap-real-snapshots.mjs")];
  it.each(files.map((f) => [path.relative(ROOT, f)]))("%s", (rel) => {
    const txt = readFileSync(path.join(ROOT, rel), "utf8");
    for (const w of FORBIDDEN) expect(txt.includes(w), `${rel} contains "${w}"`).toBe(false);
    expect(EMOJI.test(txt), `${rel} contains emoji`).toBe(false);
    expect(txt).not.toMatch(/href=["']#["']|href=["']["']/);
  });
});

describe("device resolver (ko↔en, abbreviations, chosung, typos)", () => {
  it.each([
    ["소니 xm5", "sony-wh-1000xm5", "audio"],
    ["리코 gr3x", "ricoh-gr-iiix", "camera"],
    ["맥북프로 m4", "macbook-pro-m4", "laptop_pc"],
    ["ep-133", "teenage-engineering-ep-133-k-o-ii", "audio"],
    ["로지텍 mx master 3s", "logitech-mx-master-3s", "peripherals"],
    ["다이슨 에어스트레이트", "dyson-airstrait", "general_gear"],
    ["Sony WH-1000XM5", "sony-wh-1000xm5", "audio"],
    ["후지 x100vi", "fujifilm-x100vi", "camera"],
  ])("%s → %s", (q, slug, domain) => {
    const d = resolveDevice(q);
    expect(d.slug).toBe(slug);
    expect(d.domain).toBe(domain);
    expect(d.matchGroups.length).toBeGreaterThan(0);
  });

  it("resolves chosung-only input ㅁㅂㅍㄹ to MacBook Pro", () => {
    expect(chosung("맥북프로")).toBe("ㅁㅂㅍㄹ");
    expect(matchCatalog("ㅁㅂㅍㄹ")[0].entry.en).toBe("MacBook Pro M4");
    expect(resolveDevice("ㅁㅂㅍㄹ").slug).toBe("macbook-pro-m4");
  });

  it("tolerates a one-letter typo", () => {
    expect(resolveDevice("mx mastr 3s").slug).toBe("logitech-mx-master-3s");
  });

  it("transliterates an unknown device and picks a domain", () => {
    const d = resolveDevice("젠하이저 모멘텀 4");
    expect(d.fromCatalog).toBe(false);
    expect(d.canonicalNameEn).toContain("Sennheiser");
    expect(d.domain).toBe("audio");
  });
});

describe("clean-room compiler", () => {
  it("attaches Korean particles by final consonant", () => {
    expect(josa("배터리", "이/가")).toBe("배터리가");
    expect(josa("힌지", "을/를")).toBe("힌지를");
    expect(josa("음질", "을/를")).toBe("음질을");
  });

  it("composes indirect speech for every slot combination", () => {
    for (const polarity of [1, -1] as const)
      for (const part of [undefined, "힌지"])
        for (const duration of [undefined, "1년"])
          for (const term of ["아쉬움", "만족도", "갈라짐", "편안함"]) {
            const t = composeSentence({ subject: "해외 포럼 실사용 글", count: 2, unit: "건", polarity, axisLabel: "내구성·AS", term, part, duration, axisKey: "durability" });
            expect(t).toMatch(TESTIMONY_END);
          }
  });

  it("keeps axis-specific quality words on their own axis", () => {
    expect(normTerm("휴대성", "image", 1)).toBe("만족도");
    expect(normTerm("휴대성", "portability", 1)).toBe("휴대성");
    expect(normTerm("착용 압박", "battery", -1)).toBe("아쉬움");
  });

  it("never echoes the same noun twice", () => {
    const a = composeSentence({ subject: "해외 유튜브 리뷰", count: 1, unit: "편", polarity: -1, axisLabel: "빌드품질", term: "무게 부담", part: "무게", axisKey: "build" });
    expect(a).not.toMatch(/무게.*무게/);
    const b = composeSentence({ subject: "해외 유튜브 리뷰", count: 4, unit: "편", polarity: 1, axisLabel: "가격 가치", term: "가격 대비 가치", duration: "1년", axisKey: "value" });
    expect(b).not.toMatch(/가격.*가격.*가격/);
    expect(b).toMatch(TESTIMONY_END);
  });

  it("extracts facts without keeping the sentence", () => {
    const m = extractMentions("After a year the hinge cracked and I had to send it for repair.", AXES.audio, { medium: "text" });
    expect(m[0]).toMatchObject({ axis: "durability", polarity: -1, part: "힌지", duration: "1년" });
    expect(m[0].weight).toBeCloseTo(1.65);
    expect(JSON.stringify(m)).not.toContain("hinge cracked");
  });

  it("does not read 노이즈캔슬링 as a noise complaint or 2023년 as a duration", () => {
    const m = extractMentions("2023년에 산 헤드폰인데 노이즈캔슬링이 정말 좋아요.", AXES.audio, { medium: "text" });
    expect(m[0]).toMatchObject({ axis: "anc", polarity: 1 });
    expect(m[0].duration).toBeUndefined();
  });
});

describe("realtime harvest pipeline (live network)", () => {
  it("streams resolving → kr_web_ready → youtube_ready → global_ready → complete for an unseen device", async () => {
    const events: StreamEvent["type"][] = [];
    const done = await harvestDevice("Teenage Engineering EP-133", { refresh: true, save: false, onEvent: (e) => events.push(e.type) });
    expect(events).toEqual(["resolving", "kr_web_ready", "youtube_ready", "global_ready", "complete"]);
    expect(done.snapshot || done.insufficient).toBeTruthy();
    if (done.snapshot) {
      expect(done.snapshot.device.slug).toBe("teenage-engineering-ep-133-k-o-ii");
      for (const t of done.snapshot.testimonies) expect(t.text).toMatch(TESTIMONY_END);
      for (const u of collectUrls(done.snapshot)) expect(u).toMatch(/^https:\/\//);
    }
  }, 60_000);
});
