"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { DOMAIN_LABEL } from "@/lib/axes";
import { isVerified } from "@/lib/cleanroom-compiler";
import type { Domain, ManifestEntry } from "@/lib/types";
import { SpreadBar } from "./charts";

type Tab = "gap" | "hype" | "verified" | "region";
const TABS: { key: Tab; label: string; hint: string }[] = [
  { key: "gap", label: "전체 괴리 순위 Δ↑", hint: "6개 축 가중 평균 격차가 큰 순서" },
  { key: "hype", label: "영상 과열 주의", hint: "영상 종합이 실사용 글 종합보다 높은 기기" },
  { key: "verified", label: "글·영상 검증 명기", hint: "영상·글 모두 75 이상, 종합 격차 8pt 미만, 15pt 넘는 축 없음" },
  { key: "region", label: "국내외 온도차", hint: "국내와 해외 평가 차이가 큰 순서" },
];

function rows(list: ManifestEntry[], tab: Tab): ManifestEntry[] {
  const g = (e: ManifestEntry) => e.videoComposite - e.textComposite;
  switch (tab) {
    case "gap":
      return [...list].sort((a, b) => b.compositeGapScore - a.compositeGapScore);
    case "hype":
      return list.filter((e) => g(e) > 0).sort((a, b) => g(b) - g(a));
    case "verified":
      return list
        .filter((e) => isVerified(e.videoComposite, e.textComposite, e.maxGapAxis.delta))
        .sort((a, b) => Math.min(b.videoComposite, b.textComposite) - Math.min(a.videoComposite, a.textComposite));
    case "region":
      return [...list].sort((a, b) => Math.abs(b.regionalDiff) - Math.abs(a.regionalDiff));
  }
}

export function Leaderboard({ entries }: { entries: ManifestEntry[] }) {
  const [tab, setTab] = useState<Tab>("gap");
  const [domain, setDomain] = useState<Domain | "all">("all");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [cap, setCap] = useState({ x: 0, y: 0, w: 0, h: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[TABS.findIndex((t) => t.key === tab)];
      if (el) setCap({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tab]);

  const domains = useMemo(() => [...new Set(entries.map((e) => e.domain))], [entries]);
  const list = rows(domain === "all" ? entries : entries.filter((e) => e.domain === domain), tab);

  return (
    <section id="leaderboard" aria-labelledby="lb-title" className="mt-[calc(var(--gap)*4)]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">실시간 여론 괴리 리더보드</p>
          <h2 id="lb-title" className="mt-1 text-[length:var(--fs-2xl)] font-extrabold leading-tight tracking-[-0.03em]">
            영상과 실사용 글이 가장 엇갈린 기기
          </h2>
        </div>
        <p className="text-[length:var(--fs-sm)] text-[color:var(--ink-2)]">{TABS.find((t) => t.key === tab)?.hint}</p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="리더보드 정렬" className="relative grid w-full grid-cols-2 rounded-2xl border hairline bg-white p-1 sm:flex sm:w-auto sm:rounded-full">
          <span aria-hidden className="capsule absolute left-0 top-0 rounded-full bg-[color:var(--ink)]" style={{ transform: `translate(${cap.x}px, ${cap.y}px)`, width: cap.w, height: cap.h, opacity: cap.w ? 1 : 0 }} />
          {TABS.map((t, i) => (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`relative z-10 whitespace-nowrap rounded-full px-4 py-2 text-[length:var(--fs-sm)] font-semibold transition-colors duration-300 ${tab === t.key ? "text-white" : "text-[color:var(--ink-2)] hover:text-[color:var(--ink)]"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label="도메인 필터">
          {(["all", ...domains] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDomain(d)}
              aria-pressed={domain === d}
              className={`press rounded-full border px-3 py-1 text-[length:var(--fs-xs)] font-semibold ${domain === d ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-white" : "hairline bg-white text-[color:var(--ink-2)]"}`}
            >
              {d === "all" ? "전체 도메인" : DOMAIN_LABEL[d]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4 text-[length:var(--fs-xs)] font-semibold text-[color:var(--meta)]">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[color:var(--amber)]" />실사용 글</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[color:var(--cyan)]" />영상 리뷰</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-4 rounded-full bg-[color:var(--vermilion)]" />격차 15pt 이상</span>
      </div>

      <ol className="mt-3 grid gap-2">
        {list.length === 0 && (
          <li className="card px-6 py-8 text-[length:var(--fs-base)] text-[color:var(--ink-2)]">
            이 조건을 만족하는 실측 기기가 아직 없어요. 다른 탭을 보거나 새 기기를 검색해 아카이브를 늘려 주세요.
          </li>
        )}
        {list.map((e, i) => (
          <li key={e.slug} className="rise" style={{ ["--i" as string]: i }}>
            <Link
              href={`/device/${e.slug}`}
              className="card lift grid items-center gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[3ch_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_auto]"
            >
              <span className="mono text-[length:var(--fs-lg)] font-bold text-[color:var(--meta)]">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0">
                <span className="block truncate text-[length:var(--fs-lg)] font-bold tracking-[-0.02em]">{e.nameKo}</span>
                <span className="block truncate text-[length:var(--fs-xs)] text-[color:var(--meta)]">
                  {e.nameEn} · {DOMAIN_LABEL[e.domain]} · 표본 <span className="mono">{e.videos + e.textDocs}</span>건
                </span>
              </span>
              <span className="min-w-0">
                <span className="mb-1 flex justify-between text-[length:var(--fs-xs)] font-semibold text-[color:var(--ink-2)]">
                  <span>{e.maxGapAxis.label}</span>
                  <span className={`mono ${Math.abs(e.maxGapAxis.delta) >= 15 ? "text-[color:var(--neg)]" : ""}`}>
                    Δ{e.maxGapAxis.delta > 0 ? "+" : ""}
                    {e.maxGapAxis.delta}
                  </span>
                </span>
                <SpreadBar text={e.maxGapAxis.textScore} video={e.maxGapAxis.videoScore} compact />
              </span>
              <span className="line-clamp-2 text-[length:var(--fs-sm)] text-[color:var(--ink-2)]">{e.verdict}</span>
              <span className="text-[length:var(--fs-sm)] font-bold text-[color:var(--ink)] max-md:hidden">리포트 →</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
