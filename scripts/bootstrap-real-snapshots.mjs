#!/usr/bin/env node
// Bakes Day-1 snapshots by calling the real keyless harvest engine (no fixtures, no mock data).
import { tsImport } from "tsx/esm/api";

const DEVICES = [
  "소니 WH-1000XM5",
  "맥북 프로 M4",
  "리코 GR IIIx",
  "로지텍 MX Master 3S",
  "에어팟 맥스",
  "해피해킹 HHKB",
  "스팀덱 OLED",
  "후지필름 X100VI",
];
const POLITE_DELAY_MS = 2200;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { harvestDevice } = await tsImport("../src/lib/pipeline.ts", import.meta.url);
const refresh = !process.argv.includes("--reuse");
const rows = [];

const RETRY_COOLDOWN_MS = 20_000;
const ytFailed = (r) => (r.snapshot?.runs ?? r.insufficient?.runs ?? []).some((x) => x.channel === "youtube" && !x.ok);

for (const [i, q] of DEVICES.entries()) {
  if (i > 0) await sleep(POLITE_DELAY_MS);
  let r = await harvestDevice(q, { refresh, save: true });
  if (r.insufficient && ytFailed(r)) {
    const note = r.insufficient.runs.find((x) => x.channel === "youtube")?.note;
    console.warn(`[retry] ${q}: youtube unavailable (${note}) — cooling down ${RETRY_COOLDOWN_MS / 1000}s`);
    await sleep(RETRY_COOLDOWN_MS);
    r = await harvestDevice(q, { refresh: true, save: true });
  }
  const s = r.snapshot;
  if (!s) {
    rows.push({ device: q, status: "INSUFFICIENT", reason: r.insufficient?.reason, validDocs: r.insufficient?.validDocs ?? 0 });
    continue;
  }
  rows.push({
    device: s.device.canonicalNameKo,
    slug: s.slug,
    saved: r.saved || r.cached,
    source: r.cached ? "fresh snapshot (<7d)" : "live harvest",
    ms: r.ms,
    videos: s.counts.videos,
    textDocs: s.counts.textDocs,
    video: s.videoComposite,
    text: s.textComposite,
    maxGap: `${s.maxGapAxis.label} ${s.maxGapAxis.delta > 0 ? "+" : ""}${s.maxGapAxis.delta}`,
    cards: s.testimonies.length,
  });
}
console.table(rows);
const failed = rows.filter((r) => !r.saved);
if (failed.length) {
  console.error(`not saved: ${failed.map((f) => f.device).join(", ")}`);
  process.exitCode = 1;
}
