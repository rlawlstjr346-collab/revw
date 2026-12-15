"use client";

import { useState } from "react";
import { GAP_ALERT } from "@/lib/cleanroom-compiler";
import type { AxisScore } from "@/lib/types";
import { polygon } from "../charts";

const R = 150;
const C = 210;

export function RadarChart({ scores, active, onSelect }: { scores: AxisScore[]; active: string | null; onSelect: (k: string | null) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = scores.length;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: C + Math.cos(a) * (v / 100) * R, y: C + Math.sin(a) * (v / 100) * R, a };
  };
  return (
    <figure className="relative">
      <svg viewBox="-100 -12 620 444" className="radar mx-auto h-auto w-full max-w-[min(100%,clamp(560px,40vw,1400px))]" role="img" aria-label="6축 형태 왜곡 오버레이: 영상 리뷰와 실사용 글 점수 비교">
        {[25, 50, 75, 100].map((k) => (
          <polygon key={k} points={polygon(Array(n).fill(k), R, C, C)} fill="none" stroke="rgba(255,255,255,0.08)" />
        ))}
        {scores.map((_, i) => {
          const p = pt(i, 100);
          return <line key={i} x1={C} y1={C} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.08)" />;
        })}
        <polygon
          points={polygon(scores.map((s) => s.textScore), R, C, C)}
          fill="rgba(245,158,11,0.16)"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinejoin="round"
          style={{ strokeDasharray: 1400, ["--len" as string]: 1400, animation: "draw 1.1s var(--ease-out) both" }}
        />
        <polygon
          points={polygon(scores.map((s) => s.videoScore), R, C, C)}
          fill="rgba(56,189,248,0.14)"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinejoin="round"
          style={{ strokeDasharray: 1400, ["--len" as string]: 1400, animation: "draw 1.1s 120ms var(--ease-out) both", filter: "drop-shadow(0 0 6px rgba(56,189,248,0.35))" }}
        />
        {scores.map((s, i) => {
          const tv = pt(i, s.videoScore);
          const tt = pt(i, s.textScore);
          const lbl = pt(i, 115);
          const alert = s.videoN > 0 && s.textN > 0 && Math.abs(s.delta) >= GAP_ALERT;
          const on = active === s.key || hover === i;
          return (
            <g key={s.key}>
              {/* hollow vertex = no evidence on that side (value is the shrinkage baseline, not a measurement) */}
              <circle cx={tt.x} cy={tt.y} r={on ? 6 : 4} fill={s.textN ? "#F59E0B" : "#111317"} stroke={s.textN ? "#111317" : "#F59E0B"} strokeWidth="2" />
              <circle cx={tv.x} cy={tv.y} r={on ? 6 : 4} fill={s.videoN ? "#38BDF8" : "#111317"} stroke={s.videoN ? "#111317" : "#38BDF8"} strokeWidth="2" />
              <text
                x={lbl.x}
                y={lbl.y}
                textAnchor={Math.abs(Math.cos(lbl.a)) < 0.2 ? "middle" : Math.cos(lbl.a) > 0 ? "start" : "end"}
                dominantBaseline="middle"
                fontWeight={700}
                fill={alert ? "#FF6B61" : on ? "#FFFFFF" : "#C9CED6"}
                className="cursor-pointer"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onSelect(active === s.key ? null : s.key)}
              >
                {s.label}
                {alert ? " ▲" : ""}
              </text>
              <circle
                cx={pt(i, 100).x}
                cy={pt(i, 100).y}
                r="22"
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                role="button"
                aria-label={`${s.label}: 영상 ${s.videoScore}, 글 ${s.textScore}, 격차 ${s.delta}`}
                onClick={() => onSelect(active === s.key ? null : s.key)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(active === s.key ? null : s.key)}
              />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="mono pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-lg border border-white/10 bg-black/80 px-3 py-1.5 text-[length:var(--fs-xs)] text-white backdrop-blur">
          {scores[hover].label} · <span className="text-[#38BDF8]">영상 {scores[hover].videoScore}</span> · <span className="text-[#F59E0B]">글 {scores[hover].textScore}</span> · Δ
          {scores[hover].delta > 0 ? "+" : ""}
          {scores[hover].delta}
        </div>
      )}
    </figure>
  );
}

export function DumbbellChart({ scores, active, onSelect }: { scores: AxisScore[]; active: string | null; onSelect: (k: string | null) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="mono grid grid-cols-[5.4rem_minmax(0,1fr)_2.8rem] sm:grid-cols-[minmax(6.5rem,8.5rem)_minmax(0,1fr)_4.2rem] gap-3 px-3 pb-1 text-[length:var(--fs-xs)] text-[color:var(--pocket-meta)]">
        <span>평가 축</span>
        <span className="flex justify-between">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </span>
        <span className="text-right">Δ</span>
      </div>
      {scores.map((s) => {
        const lo = Math.min(s.videoScore, s.textScore);
        const hi = Math.max(s.videoScore, s.textScore);
        const measured = s.videoN > 0 && s.textN > 0;
        const alert = measured && Math.abs(s.delta) >= GAP_ALERT;
        const on = active === s.key;
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(on ? null : s.key)}
            className={`grid grid-cols-[5.4rem_minmax(0,1fr)_2.8rem] sm:grid-cols-[minmax(6.5rem,8.5rem)_minmax(0,1fr)_4.2rem] items-center gap-3 rounded-xl px-3 py-3 text-left transition-[background-color,transform] duration-200 hover:bg-white/[0.04] active:scale-[0.99] ${on ? "bg-white/[0.07] ring-1 ring-white/15" : ""}`}
          >
            <span className="min-w-0">
              <span className={`block truncate text-[length:var(--fs-sm)] font-bold ${alert ? "text-[#FF6B61]" : "text-[color:var(--pocket-ink)]"}`}>{s.label}</span>
              <span className="mono block text-[length:var(--fs-xs)] text-[color:var(--pocket-meta)]">
                {measured ? `근거 ${s.videoN}·${s.textN}` : `근거 없음 ${s.videoN}·${s.textN}`}
              </span>
            </span>
            <span className="relative h-6">
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
              <span className="absolute top-1/2 h-px w-px -translate-y-1/2 bg-white/20" style={{ left: "50%", height: 10 }} />
              <span
                hidden={!measured}
                className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full transition-[left,width] duration-700"
                style={{ left: `${lo}%`, width: `${hi - lo}%`, background: alert ? "#FF453A" : "rgba(255,255,255,0.35)", boxShadow: alert ? "0 0 10px rgba(255,69,58,0.55)" : undefined }}
              />
              <span
                className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#111317] ${s.textN ? "bg-[#F59E0B]" : "border-2 border-dashed border-[#F59E0B] bg-[#111317]"}`}
                style={{ left: `${s.textScore}%` }}
                title={s.textN ? `글 ${s.textScore}` : "실사용 글 근거 없음"}
              />
              <span
                className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#111317] ${s.videoN ? "bg-[#38BDF8]" : "border-2 border-dashed border-[#38BDF8] bg-[#111317]"}`}
                style={{ left: `${s.videoScore}%`, boxShadow: s.videoN ? "0 0 10px rgba(56,189,248,0.6)" : undefined }}
                title={s.videoN ? `영상 ${s.videoScore}` : "영상 근거 없음"}
              />
            </span>
            <span className={`mono text-right text-[length:var(--fs-base)] font-bold ${alert ? "text-[#FF6B61]" : measured ? "text-[color:var(--pocket-ink)]" : "text-[color:var(--pocket-meta)]"}`}>
              {measured ? `${s.delta > 0 ? "+" : ""}${s.delta}` : "—"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
