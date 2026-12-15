"use client";

import type { Medium, Snapshot } from "@/lib/types";

type MediumF = "all" | Medium;
type PolF = "all" | "neg" | "pos";

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border hairline bg-white p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-full px-3 py-1 text-[length:var(--fs-xs)] font-semibold transition-colors duration-200 ${value === v ? "bg-[color:var(--ink)] text-white" : "text-[color:var(--ink-2)] hover:text-[color:var(--ink)]"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function TestimonyGrid({
  s,
  axis,
  setAxis,
  medium,
  setMedium,
  pol,
  setPol,
}: {
  s: Snapshot;
  axis: string | null;
  setAxis: (a: string | null) => void;
  medium: MediumF;
  setMedium: (m: MediumF) => void;
  pol: PolF;
  setPol: (p: PolF) => void;
}) {
  const list = s.testimonies.filter(
    (t) => (!axis || t.axis === axis) && (medium === "all" || t.medium === medium) && (pol === "all" || (pol === "neg" ? t.polarity === -1 : t.polarity === 1)),
  );
  return (
    <section id="testimonies" aria-labelledby="t-title" className="mt-[calc(var(--gap)*3)]">
      <p className="eyebrow">섹션 ④ 재구성 간접 증언</p>
      <h3 id="t-title" className="mt-1 text-[length:var(--fs-2xl)] font-extrabold tracking-[-0.03em]">
        실제로 이렇게 말했어요
      </h3>

      <div className="mt-5 flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="평가 축 필터">
          {[{ key: null as string | null, label: "전체" }, ...s.axes].map((a) => (
            <button
              key={a.key ?? "all"}
              type="button"
              aria-pressed={axis === a.key}
              onClick={() => setAxis(a.key)}
              className={`press rounded-full border px-3.5 py-1.5 text-[length:var(--fs-sm)] font-semibold ${axis === a.key ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-white" : "hairline bg-white text-[color:var(--ink-2)]"}`}
            >
              {a.label}
            </button>
          ))}
          {axis && (
            <button type="button" onClick={() => setAxis(null)} className="press rounded-full px-3 py-1.5 text-[length:var(--fs-sm)] font-semibold text-[color:var(--neg)] underline-offset-4 hover:underline">
              축 필터 해제
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Seg label="매체 필터" value={medium} onChange={setMedium} options={[["all", "전체 매체"], ["text", "실사용 글만"], ["video", "영상 리뷰만"]]} />
          <Seg label="극성 필터" value={pol} onChange={setPol} options={[["all", "전체"], ["neg", "불만·주의"], ["pos", "만족"]]} />
        </div>
      </div>

      {list.length === 0 ? (
        <p className="card mt-4 px-6 py-8 text-[length:var(--fs-base)] text-[color:var(--ink-2)]">
          이 조건에 해당하는 증언이 수집되지 않았어요. 필터를 넓혀 보세요.
        </p>
      ) : (
        <ul className="mt-4 grid gap-[var(--gap)] md:grid-cols-2 xl:grid-cols-3 min-[2200px]:grid-cols-4">
          {list.map((t, i) => (
            <li key={t.id} className="card lift rise flex flex-col p-[var(--pad)]" style={{ ["--i" as string]: i }}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md px-2 py-0.5 text-[length:var(--fs-xs)] font-bold ${t.polarity === -1 ? "bg-[color:var(--neg-bg)] text-[color:var(--neg)]" : "bg-[color:var(--pos-bg)] text-[color:var(--pos)]"}`}
                >
                  {t.polarity === -1 ? "불만" : "만족"} · 언급 <span className="mono">{t.mentionCount}</span>건
                </span>
                <span className="rounded-md border hairline px-2 py-0.5 text-[length:var(--fs-xs)] font-semibold text-[color:var(--ink-2)]">{t.axisLabel}</span>
                {t.context.map((c) => (
                  <span key={c} className="text-[length:var(--fs-xs)] font-medium text-[color:var(--meta)]">
                    #{c}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[length:var(--fs-base)] font-medium leading-relaxed text-[color:var(--ink)]">{t.text}</p>
              <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
                {t.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press inline-flex max-w-[16rem] items-center gap-1 truncate rounded-full border hairline bg-[color:var(--bg)] px-2.5 py-0.5 text-[length:var(--fs-xs)] font-semibold text-[color:var(--ink-2)] hover:border-[color:var(--line-strong)] hover:text-[color:var(--ink)]"
                    >
                      <span className="truncate">{src.label}</span>
                      <svg aria-hidden viewBox="0 0 12 12" className="size-[0.8em] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M4 2h6v6M10 2 3.5 8.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
