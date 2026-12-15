"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHANNEL_LABEL } from "@/lib/cleanroom-compiler";
import type { InsufficientResult, ResolvedDevice, Snapshot, StreamEvent } from "@/lib/types";
import { ReportView } from "./ReportView";

type PillState = "wait" | "done" | "fail";
interface Pills {
  resolve: { s: PillState; text: string };
  kr: { s: PillState; text: string };
  yt: { s: PillState; text: string };
  global: { s: PillState; text: string };
}
const INITIAL: Pills = {
  resolve: { s: "wait", text: "모델명 해석" },
  kr: { s: "wait", text: "네이버 실사용 글" },
  yt: { s: "wait", text: "YouTube 리뷰" },
  global: { s: "wait", text: "해외 포럼" },
};

function Pill({ p }: { p: { s: PillState; text: string } }) {
  return (
    <li
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[length:var(--fs-sm)] font-semibold transition-[background-color,color,border-color] duration-500 ${
        p.s === "done" ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-white" : p.s === "fail" ? "border-[color:var(--neg)] text-[color:var(--neg)]" : "hairline bg-white text-[color:var(--meta)]"
      }`}
    >
      <span aria-hidden className={p.s === "wait" ? "breathe" : ""}>
        {p.s === "done" ? "✓" : p.s === "fail" ? "✕" : "●"}
      </span>
      <span className="mono-nums">{p.text}</span>
    </li>
  );
}

export interface Suggest {
  slug: string;
  nameKo: string;
}

export function LiveReport({ query, initial, autoStart, suggestions = [] }: { query: string; initial?: Snapshot | null; autoStart?: boolean; suggestions?: Suggest[] }) {
  const [snap, setSnap] = useState<Snapshot | null>(initial ?? null);
  const [running, setRunning] = useState(false);
  const [pills, setPills] = useState<Pills>(INITIAL);
  const [device, setDevice] = useState<ResolvedDevice | null>(null);
  const [insufficient, setInsufficient] = useState<InsufficientResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ ms: number; cached: boolean; saved: boolean } | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const start = useCallback(
    (refresh: boolean) => {
      esRef.current?.close();
      setRunning(true);
      setPills(INITIAL);
      setError(null);
      setInsufficient(null);
      setMeta(null);
      const es = new EventSource(`/api/revw/stream?q=${encodeURIComponent(query)}&refresh=${refresh ? 1 : 0}`);
      esRef.current = es;
      const on = (type: StreamEvent["type"], fn: (d: never) => void) => es.addEventListener(type, (ev) => fn(JSON.parse((ev as MessageEvent).data) as never));
      on("resolving", (d: Extract<StreamEvent, { type: "resolving" }>) => {
        setDevice(d.device);
        setPills((p) => ({ ...p, resolve: { s: "done", text: `${d.device.canonicalNameEn}` } }));
      });
      on("kr_web_ready", (d: Extract<StreamEvent, { type: "kr_web_ready" }>) =>
        setPills((p) => ({ ...p, kr: { s: d.ok ? "done" : "fail", text: `네이버 실사용 글 ${d.docs}건` } })),
      );
      on("youtube_ready", (d: Extract<StreamEvent, { type: "youtube_ready" }>) =>
        setPills((p) => ({ ...p, yt: { s: d.ok ? "done" : "fail", text: `YouTube 리뷰 ${d.videos}편` } })),
      );
      on("global_ready", (d: Extract<StreamEvent, { type: "global_ready" }>) =>
        setPills((p) => ({ ...p, global: { s: d.ok ? "done" : "fail", text: `해외 포럼 ${d.docs}건` } })),
      );
      on("complete", (d: Extract<StreamEvent, { type: "complete" }>) => {
        es.close();
        setRunning(false);
        setMeta({ ms: d.ms, cached: d.cached, saved: d.saved });
        if (d.snapshot) {
          setSnap(d.snapshot);
          if (d.cached) setPills((p) => ({ ...p, kr: { s: "done", text: `네이버 실사용 글 ${d.snapshot!.counts.byChannel.naver ?? 0}건` }, yt: { s: "done", text: `YouTube 리뷰 ${d.snapshot!.counts.byChannel.youtube ?? 0}편` }, global: { s: "done", text: `해외 포럼 ${(d.snapshot!.counts.byChannel.hn ?? 0) + (d.snapshot!.counts.byChannel.lemmy ?? 0) + (d.snapshot!.counts.byChannel.discourse ?? 0)}건` } }));
        }
        if (d.insufficient) setInsufficient(d.insufficient);
      });
      es.addEventListener("error", (ev) => {
        const data = (ev as MessageEvent).data;
        es.close();
        setRunning(false);
        setError(data ? (JSON.parse(data) as { message: string }).message : "실시간 연결이 끊겼어요. 잠시 후 다시 시도해 주세요.");
      });
    },
    [query],
  );

  useEffect(() => {
    if (autoStart) start(false);
    return () => esRef.current?.close();
  }, [autoStart, start]);

  const showPills = running || (!snap && (meta || error)) || (meta && !meta.cached);

  return (
    <div>
      {showPills && (
        <div className="rise mb-[calc(var(--gap)*2)]" aria-live="polite">
          <p className="eyebrow">{running ? "실시간 수집 중" : "수집 완료"}{device ? ` · ${device.canonicalNameKo}` : ""}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            <Pill p={pills.resolve} />
            <Pill p={pills.kr} />
            <Pill p={pills.yt} />
            <Pill p={pills.global} />
          </ul>
          {meta && (
            <p className="mono mt-2 text-[length:var(--fs-xs)] text-[color:var(--meta)]">
              {meta.cached ? "7일 이내 스냅샷 재사용" : "실시간 수집"} · {(meta.ms / 1000).toFixed(2)}s
              {meta.saved && snap ? (
                <>
                  {" · "}
                  <Link href={`/device/${snap.slug}`} className="font-semibold text-[color:var(--ink)] underline underline-offset-4">
                    아카이브에 저장됨 · 고정 리포트 열기
                  </Link>
                </>
              ) : null}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="card mb-6 border-[color:var(--neg)] p-[var(--pad)] text-[color:var(--neg)]" role="alert">
          {error}
          <button type="button" onClick={() => start(false)} className="press ml-3 font-bold underline underline-offset-4">
            다시 시도
          </button>
        </div>
      )}

      {insufficient && (
        <section className="card rise p-[var(--pad)]" aria-labelledby="gate-title">
          <p className="eyebrow">정직한 표본 게이트</p>
          <h1 id="gate-title" className="mt-1 text-[length:var(--fs-2xl)] font-extrabold tracking-[-0.03em]">
            {insufficient.device.canonicalNameKo}: 유효 근거 <span className="mono">{insufficient.validDocs}</span>건
          </h1>
          <p className="mt-2 max-w-[60ch] text-[length:var(--fs-base)] text-[color:var(--ink-2)]">
            {insufficient.reason} 근거 없이 채운 점수는 판독이 아니라서 그래프를 그리지 않았어요. 모델명을 더 정확히 적거나, 잠시 후 다시 수집하거나, 아래 실측 기기를 확인해 보세요.
          </p>
          <p className="mono mt-2 text-[length:var(--fs-sm)] text-[color:var(--ink-2)]">
            유효 영상 {insufficient.validVideos}편 · 유효 실사용 글 {insufficient.validTexts}건
          </p>
          <ul className="mono mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[length:var(--fs-sm)] text-[color:var(--ink-2)]">
            {(Object.keys(CHANNEL_LABEL) as (keyof typeof CHANNEL_LABEL)[]).map((c) => (
              <li key={c}>
                {CHANNEL_LABEL[c]} 수집 {insufficient.byChannel[c] ?? 0}건
              </li>
            ))}
          </ul>
          {suggestions.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <Link key={s.slug} href={`/device/${s.slug}`} className="press rounded-full border hairline bg-white px-3 py-1 text-[length:var(--fs-sm)] font-semibold text-[color:var(--ink-2)]">
                  {s.nameKo}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {snap && !insufficient && <ReportView s={snap} onRefresh={() => start(true)} refreshing={running} />}

      {!snap && running && (
        <div className="grid gap-[var(--gap)]" aria-hidden>
          <div className="h-[clamp(120px,10vw,260px)] rounded-2xl bg-white/70 breathe" />
          <div className="h-[clamp(300px,24vw,640px)] rounded-3xl bg-[color:var(--pocket)] opacity-90 breathe" />
        </div>
      )}
    </div>
  );
}
