"use client";

import { useState } from "react";
import { DOMAIN_LABEL } from "@/lib/axes";
import { CHANNEL_LABEL, GAP_ALERT } from "@/lib/cleanroom-compiler";
import type { Badge, Medium, Snapshot } from "@/lib/types";
import { PlatformCard, RegionalCard } from "./InsightCards";
import { DumbbellChart, RadarChart } from "./PocketCharts";
import { TestimonyGrid } from "./TestimonyGrid";

const BADGE: Record<Badge, { label: string; cls: string }> = {
  HYPE_GAP: { label: "영상 과열", cls: "bg-[color:var(--neg-bg)] text-[color:var(--neg)]" },
  SLEEPER_HIT: { label: "숨은 실사용 강자", cls: "bg-[color:var(--pos-bg)] text-[color:var(--pos)]" },
  VERIFIED_GEM: { label: "글·영상 검증 명기", cls: "bg-[color:var(--ink)] text-white" },
  KR_PENALTY: { label: "국내 감점", cls: "bg-[#fff4e0] text-[#8a5300]" },
};

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function ReportView({ s, onRefresh, refreshing }: { s: Snapshot; onRefresh?: () => void; refreshing?: boolean }) {
  const [axis, setAxis] = useState<string | null>(null);
  const [medium, setMedium] = useState<"all" | Medium>("all");
  const [pol, setPol] = useState<"all" | "neg" | "pos">("all");

  const selectAxis = (k: string | null) => {
    setAxis(k);
    if (k) requestAnimationFrame(() => document.getElementById("testimonies")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const max = s.maxGapAxis;

  return (
    <article>
      {/* verdict header */}
      <header className="rise grid gap-[var(--gap)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[length:var(--fs-xs)] font-semibold text-[color:var(--meta)]">
            <span className="rounded-full border hairline bg-white px-2.5 py-0.5 text-[color:var(--ink-2)]">{DOMAIN_LABEL[s.device.domain]}</span>
            <span>
              영상 <span className="mono text-[color:var(--ink)]">{s.counts.videos}</span>편 · 실사용 글 <span className="mono text-[color:var(--ink)]">{s.counts.textDocs}</span>건 · 언급{" "}
              <span className="mono text-[color:var(--ink)]">{s.counts.totalMentions}</span>회
            </span>
            <span className="mono">수집 {fmtDate(s.harvestedAt)}</span>
          </div>
          <h1 className="mt-2 text-[length:var(--fs-3xl)] font-extrabold leading-[1.05] tracking-[-0.045em]">{s.device.canonicalNameKo}</h1>
          <p className="mt-1 text-[length:var(--fs-lg)] font-medium text-[color:var(--meta)]">{s.device.canonicalNameEn}</p>
          <p className="mt-4 max-w-[60ch] text-[length:var(--fs-lg)] font-semibold leading-snug text-[color:var(--ink)]">{s.verdict}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {Math.abs(max.delta) >= GAP_ALERT && (
              <span className="rounded-full bg-[color:var(--vermilion)] px-3 py-1 text-[length:var(--fs-xs)] font-bold text-white">
                최대 괴리 주의 · {max.label} <span className="mono">Δ{max.delta > 0 ? "+" : ""}{max.delta}</span>
              </span>
            )}
            {s.badges.map((b) => (
              <span key={b} className={`rounded-full px-3 py-1 text-[length:var(--fs-xs)] font-bold ${BADGE[b].cls}`}>
                {BADGE[b].label}
              </span>
            ))}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="press ml-auto rounded-full border border-[color:var(--ink)] px-4 py-1.5 text-[length:var(--fs-sm)] font-bold text-[color:var(--ink)] hover:bg-[color:var(--ink)] hover:text-white disabled:opacity-50"
              >
                {refreshing ? "재수집 중" : "↻ 지금 실시간 재수집"}
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-[var(--gap)]">
          {([["영상 크리에이터 종합", s.videoComposite, "#0369a1", "var(--cyan)"], ["실사용자 글 종합", s.textComposite, "#9a5f00", "var(--amber)"]] as const).map(([l, v, ink, dot]) => (
            <div key={l} className="card p-[var(--pad)]">
              <p className="flex items-center gap-1.5 text-[length:var(--fs-xs)] font-bold text-[color:var(--ink-2)]">
                <span className="size-2.5 rounded-full" style={{ background: dot }} />
                {l}
              </p>
              <p className="mono mt-2 text-[length:var(--fs-3xl)] font-bold leading-none" style={{ color: ink }}>
                {v}
              </p>
              <p className="mono mt-2 text-[length:var(--fs-xs)] text-[color:var(--meta)]">/ 100 · 베이지안 보정</p>
            </div>
          ))}
          <p className="col-span-2 text-[length:var(--fs-xs)] text-[color:var(--meta)]">
            종합 괴리도 <span className="mono font-bold text-[color:var(--ink)]">{s.compositeGapScore}</span>pt · 근거가 많은 축일수록 가중치가 커요
          </p>
        </div>
      </header>

      {/* dark chart pocket */}
      <section className="pocket rise mt-[calc(var(--gap)*2)] p-[var(--pad)]" aria-labelledby="pocket-title" style={{ ["--i" as string]: 2 }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[length:var(--fs-xs)] font-bold uppercase tracking-[0.08em] text-[color:var(--pocket-meta)]">그래프 ① 6축 형태 왜곡</p>
            <h2 id="pocket-title" className="mt-1 text-[length:var(--fs-xl)] font-extrabold tracking-[-0.03em]">
              영상이 그린 모양 vs 실제 쓴 사람이 그린 모양
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 text-[length:var(--fs-xs)] font-semibold text-[color:var(--pocket-meta)]">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#38BDF8]" />영상 크리에이터</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#F59E0B]" />실사용 글</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-4 rounded-full bg-[#FF453A]" />|Δ| ≥ {GAP_ALERT}pt</span>
          </div>
        </div>
        <div className="mt-4 grid items-center gap-[calc(var(--gap)*1.5)] lg:grid-cols-2">
          <RadarChart scores={s.axisScores} active={axis} onSelect={selectAxis} />
          <div>
            <DumbbellChart scores={s.axisScores} active={axis} onSelect={selectAxis} />
            <p className="mt-3 px-3 text-[length:var(--fs-xs)] text-[color:var(--pocket-meta)]">
              축을 누르면 아래 증언 카드가 그 축으로 걸러져요. 근거 수는 영상·글 언급 횟수이고, 속이 빈 점은 근거가 없어 기기 기저 평균에 머문 값이라 격차 계산에서 빠져요.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-[calc(var(--gap)*2)] grid gap-[var(--gap)] lg:grid-cols-2">
        <RegionalCard s={s} />
        <PlatformCard s={s} />
      </div>

      <TestimonyGrid s={s} axis={axis} setAxis={setAxis} medium={medium} setMedium={setMedium} pol={pol} setPol={setPol} />

      <section className="mt-[calc(var(--gap)*3)] border-t hairline pt-5" aria-label="수집 로그">
        <p className="eyebrow">수집 로그</p>
        <ul className="mono mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[length:var(--fs-xs)] text-[color:var(--ink-2)]">
          {s.runs.map((r) => (
            <li key={r.channel}>
              {r.ok ? "✓" : "✕"} {CHANNEL_LABEL[r.channel]} {r.docs}건 · {r.ms}ms
            </li>
          ))}
          <li>총 {s.durationMs}ms</li>
        </ul>
      </section>
    </article>
  );
}
