import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Manifest, ManifestEntry, Snapshot } from "./types";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const SNAP_DIR = path.join(DATA_DIR, "snapshots");
const MANIFEST = path.join(DATA_DIR, "manifest.json");
export const SNAPSHOT_TTL_MS = 7 * 24 * 3600 * 1000;
export const MIN_SAVE_MENTIONS = 5;

const safeSlug = (slug: string) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(slug);

export async function readManifest(): Promise<Manifest> {
  try {
    return JSON.parse(await readFile(MANIFEST, "utf8")) as Manifest;
  } catch {
    return { updatedAt: new Date(0).toISOString(), devices: [] };
  }
}

export async function readSnapshot(slug: string): Promise<Snapshot | null> {
  if (!safeSlug(slug)) return null;
  try {
    return JSON.parse(await readFile(path.join(SNAP_DIR, `${slug}.json`), "utf8")) as Snapshot;
  } catch {
    return null;
  }
}

export const isFresh = (s: Snapshot) => Date.now() - new Date(s.harvestedAt).getTime() < SNAPSHOT_TTL_MS;

export function toEntry(s: Snapshot): ManifestEntry {
  return {
    slug: s.slug,
    nameKo: s.device.canonicalNameKo,
    nameEn: s.device.canonicalNameEn,
    domain: s.device.domain,
    harvestedAt: s.harvestedAt,
    videos: s.counts.videos,
    textDocs: s.counts.textDocs,
    totalMentions: s.counts.totalMentions,
    videoComposite: s.videoComposite,
    textComposite: s.textComposite,
    compositeGapScore: s.compositeGapScore,
    regionalDiff: s.regional.diff,
    maxGapAxis: {
      label: s.maxGapAxis.label,
      videoScore: s.maxGapAxis.videoScore,
      textScore: s.maxGapAxis.textScore,
      delta: s.maxGapAxis.delta,
    },
    badges: s.badges,
    verdict: s.verdict,
    mini: s.axisScores.map((a) => ({ label: a.label, video: a.videoScore, text: a.textScore })),
  };
}

async function atomicWrite(file: string, data: string) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, data);
  await rename(tmp, file);
}

let writeChain: Promise<unknown> = Promise.resolve();

/** Persist a snapshot and upsert it into the manifest. Returns false on read-only fs. */
export function saveSnapshot(s: Snapshot): Promise<boolean> {
  const job = writeChain.then(async () => {
    if (!safeSlug(s.slug) || s.counts.totalMentions < MIN_SAVE_MENTIONS) return false;
    try {
      await atomicWrite(path.join(SNAP_DIR, `${s.slug}.json`), JSON.stringify(s, null, 2) + "\n");
      const m = await readManifest();
      const devices = [toEntry(s), ...m.devices.filter((d) => d.slug !== s.slug)].sort(
        (a, b) => b.harvestedAt.localeCompare(a.harvestedAt),
      );
      await atomicWrite(MANIFEST, JSON.stringify({ updatedAt: new Date().toISOString(), devices }, null, 2) + "\n");
      return true;
    } catch {
      return false;
    }
  });
  writeChain = job.catch(() => undefined);
  return job;
}
