"use client";

import { useState } from "react";
import type { Snapshot } from "@/lib/types";

const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Gauge({ label, value, n, tone }: { label: string; value: number; n: number; tone: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[length:var(--fs-sm)] font-bold">{label}</span>
        <span className="mono text-[length:var(--fs-xl)] font-bold">{value}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[color:var(--bg)]">
        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${value}%`, background: tone }} />
      </div>
      <p className="mono mt-1 text-[length:var(--fs-xs)] text-[color:var(--meta)]">언급 {n}건 기준</p>
    </div>
  );
}

export function RegionalCard({ s }: { s: Snapshot }) {
  const r = s.regional;
  return (
    <section className="card flex flex-col p-[var(--pad)]" aria-labelledby="regional-title">
      <p className="eyebrow">그래프 ② 국내외 민심 온도차</p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="regional-title" className="text-[length:var(--fs-xl)] font-extrabold tracking-[-0.03em]">
          국내 <span className="mono">{r.krScore}</span> vs 해외 <span className="mono">{r.globalScore}</span>
        </h3>
        <span className={`rounded-full px-3 py-1 text-[length:var(--fs-xs)] font-bold ${Math.abs(r.diff) >= 10 ? "bg-[color:var(--neg-bg)] text-[color:var(--neg)]" : "bg-[color:var(--bg)] text-[color:var(--ink-2)]"}`}>
          온도차 <span className="mono">{r.diff > 0 ? "+" : ""}{r.diff}</span>pt · {r.cause}
        </span>
      </div>
      <div className="mt-6 grid gap-5">
        <Gauge label="국내 (네이버 · 한국어 영상)" value={r.krScore} n={r.krN} tone="#111315" />
        <Gauge label="해외 (영문 영상 · 포럼)" value={r.globalScore} n={r.globalN} tone="#5B6472" />
      </div>
      <div className="mt-6 grid gap-4 border-t hairline pt-5 sm:grid-cols-2">
        {([["국내 주요 불만", r.krComplaints], ["해외 주요 불만", r.globalComplaints]] as const).map(([t, list]) => (
          <div key={t}>
            <p className="text-[length:var(--fs-xs)] font-bold text-[color:var(--meta)]">{t}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {list.length ? (
                list.map((k) => (
                  <li key={k} className="rounded-md bg-[color:var(--neg-bg)] px-2 py-0.5 text-[length:var(--fs-xs)] font-semibold text-[color:var(--neg)]">
                    {k}
                  </li>
                ))
              ) : (
                <li className="text-[length:var(--fs-xs)] text-[color:var(--meta)]">구체적 불만 키워드가 수집되지 않았어요</li>
              )}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PlatformCard({ s }: { s: Snapshot }) {
  const [preview, setPreview] = useState<string | null>(null);
  const active = s.timestamps.find((t) => `${t.videoId}-${t.sec}` === preview);
  return (
    <section className="card flex flex-col p-[var(--pad)]" aria-labelledby="platform-title">
      <p className="eyebrow">그래프 ③ 플랫폼별 여론 지형도</p>
      <h3 id="platform-title" className="mt-1 text-[length:var(--fs-xl)] font-extrabold tracking-[-0.03em]">
        어디서 무엇을 말했나
      </h3>
      <ul className="mt-5 grid gap-3.5">
        {s.platforms.map((p) => {
          const tot = p.pos + p.neu + p.neg || 1;
          return (
            <li key={p.channel}>
              <div className="flex items-baseline justify-between text-[length:var(--fs-sm)]">
                <span className="font-bold">{p.label}</span>
                <span className="mono text-[color:var(--ink-2)]">
                  {p.docs}건 · {p.share}%
                </span>
              </div>
              <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-[color:var(--bg)]" role="img" aria-label={`긍정 ${p.pos}, 중립 ${p.neu}, 부정 ${p.neg}`}>
                <span style={{ width: `${(p.pos / tot) * 100}%` }} className="bg-[#1f9d63]" />
                <span style={{ width: `${(p.neu / tot) * 100}%` }} className="bg-[#c4c9d0]" />
                <span style={{ width: `${(p.neg / tot) * 100}%` }} className="bg-[color:var(--vermilion)]" />
              </div>
              <p className="mono mt-1 text-[length:var(--fs-xs)] text-[color:var(--meta)]">
                긍정 {p.pos} · 중립 {p.neu} · 부정 {p.neg}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 border-t hairline pt-5">
        <p className="text-[length:var(--fs-xs)] font-bold text-[color:var(--meta)]">유튜브 리뷰 구간 직행</p>
        {s.timestamps.length ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {s.timestamps.map((t) => {
              const id = `${t.videoId}-${t.sec}`;
              return (
                <li key={id} className="inline-flex overflow-hidden rounded-full border hairline bg-white text-[length:var(--fs-xs)] font-semibold">
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="press px-3 py-1 hover:bg-[color:var(--bg)]">
                    {t.channelName} · <span className="mono">{fmtSec(t.sec)}</span> {t.label}
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreview(preview === id ? null : id)}
                    aria-expanded={preview === id}
                    className="border-l hairline px-2.5 text-[color:var(--ink-2)] hover:bg-[color:var(--bg)]"
                  >
                    {preview === id ? "닫기" : "미리보기"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-[length:var(--fs-sm)] text-[color:var(--ink-2)]">수집된 리뷰 영상 설명란에 챕터 타임스탬프가 없었어요.</p>
        )}
        {active && (
          <div className="rise mt-3 overflow-hidden rounded-xl bg-black">
            <iframe
              className="aspect-video w-full"
              src={`https://www.youtube-nocookie.com/embed/${active.videoId}?start=${active.sec}&autoplay=1`}
              title={`${active.channelName} ${active.label}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
      </div>
    </section>
  );
}
