import { compile } from "./cleanroom-compiler";
import { axesFor, refineWithTitles, resolveDevice } from "./device-resolver";
import { harvestGlobalForums } from "./harvesters/global-forums";
import { harvestNaver } from "./harvesters/naver-kr";
import { harvestYouTube, searchYouTube, type RawVideo } from "./harvesters/youtube-video";
import { isFresh, readSnapshot, saveSnapshot } from "./snapshot-store";
import type { ChannelRun, HarvestDoc, StreamEvent, VideoMeta } from "./types";

export interface HarvestOptions {
  refresh?: boolean;
  save?: boolean;
  onEvent?: (e: StreamEvent) => void;
}

async function timed<T>(fn: () => Promise<T>): Promise<{ ok: true; v: T; ms: number } | { ok: false; e: Error; ms: number }> {
  const t = Date.now();
  try {
    return { ok: true, v: await fn(), ms: Date.now() - t };
  } catch (e) {
    return { ok: false, e: e as Error, ms: Date.now() - t };
  }
}

/** Open-world realtime harvest: resolve → KR web → YouTube → global forums → clean-room compile. */
export async function harvestDevice(query: string, opts: HarvestOptions = {}): Promise<StreamEvent & { type: "complete" }> {
  const t0 = Date.now();
  const emit = (e: StreamEvent) => opts.onEvent?.(e);
  let device = resolveDevice(query);

  const cachedHit = async () => {
    if (opts.refresh) return null;
    const s = await readSnapshot(device.slug);
    return s && isFresh(s) ? s : null;
  };

  let hit = await cachedHit();
  if (hit) {
    emit({ type: "resolving", device: hit.device, ms: Date.now() - t0 });
    const done = { type: "complete" as const, cached: true, ms: Date.now() - t0, snapshot: hit, saved: false };
    emit(done);
    return done;
  }

  // co-occurrence refinement for unknown model names (titles are read in RAM only)
  let preKo: Promise<RawVideo[]> | undefined;
  if (!device.fromCatalog) {
    preKo = searchYouTube(`${device.queryKo} 리뷰 단점`, "kr");
    const titles = await preKo.then((vs) => vs.map((v) => v.title)).catch(() => [] as string[]);
    device = refineWithTitles(device, titles);
    hit = await cachedHit();
    if (hit) {
      emit({ type: "resolving", device: hit.device, ms: Date.now() - t0 });
      const done = { type: "complete" as const, cached: true, ms: Date.now() - t0, snapshot: hit, saved: false };
      emit(done);
      return done;
    }
  }
  emit({ type: "resolving", device, ms: Date.now() - t0 });

  const axes = axesFor(device.domain);
  const naverP = timed(() => harvestNaver(device, axes));
  const ytP = timed(() => harvestYouTube(device, axes, preKo));
  const forumP = timed(() => harvestGlobalForums(device, axes));

  const docs: HarvestDoc[] = [];
  const runs: ChannelRun[] = [];
  let videos: VideoMeta[] = [];

  const naver = await naverP;
  if (naver.ok) docs.push(...naver.v);
  runs.push({ channel: "naver", ok: naver.ok, ms: naver.ms, docs: naver.ok ? naver.v.length : 0, ...(naver.ok ? {} : { note: naver.e.message.slice(0, 80) }) });
  emit({ type: "kr_web_ready", docs: naver.ok ? naver.v.length : 0, ms: Date.now() - t0, ok: naver.ok });

  const yt = await ytP;
  if (yt.ok) {
    docs.push(...yt.v.docs);
    videos = yt.v.videos;
  }
  runs.push({ channel: "youtube", ok: yt.ok, ms: yt.ms, docs: yt.ok ? yt.v.docs.length : 0, ...(yt.ok ? {} : { note: yt.e.message.slice(0, 80) }) });
  emit({ type: "youtube_ready", videos: videos.length, ms: Date.now() - t0, ok: yt.ok });

  const forum = await forumP;
  if (forum.ok) {
    docs.push(...forum.v.docs);
    runs.push(...forum.v.runs);
  }
  emit({
    type: "global_ready",
    docs: forum.ok ? forum.v.docs.length : 0,
    ms: Date.now() - t0,
    ok: forum.ok && forum.v.runs.some((r) => r.ok),
    channels: forum.ok ? forum.v.runs : [],
  });

  const result = compile({ device, docs, videos, runs }, Date.now() - t0);
  let saved = false;
  if (result.snapshot && opts.save !== false) {
    // a run with a failed channel must not overwrite an existing complete snapshot
    const degraded = runs.some((r) => !r.ok);
    const existing = degraded ? await readSnapshot(device.slug) : null;
    if (!existing) saved = await saveSnapshot(result.snapshot);
  }
  const done = { type: "complete" as const, cached: false, ms: Date.now() - t0, ...result, saved };
  emit(done);
  return done;
}
