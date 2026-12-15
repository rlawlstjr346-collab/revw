import Link from "next/link";
import { DOMAIN_LABEL } from "@/lib/axes";
import type { ManifestEntry } from "@/lib/types";
import { MiniRadar } from "./charts";

const fmt = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
};

export function ArchiveGrid({ entries }: { entries: ManifestEntry[] }) {
  if (!entries.length) return null;
  return (
    <section aria-labelledby="archive-title" className="mt-[calc(var(--gap)*4)]">
      <p className="eyebrow">최근 실측 아카이브</p>
      <h2 id="archive-title" className="mt-1 text-[length:var(--fs-2xl)] font-extrabold leading-tight tracking-[-0.03em]">
        6축 형태로 보는 최근 판독
      </h2>
      <div className="mt-5 grid gap-[var(--gap)] sm:grid-cols-2 xl:grid-cols-3 min-[2200px]:grid-cols-4">
        {entries.map((e, i) => (
          <Link key={e.slug} href={`/device/${e.slug}`} className="card lift rise grid grid-cols-[minmax(0,1fr)_38%] gap-4 overflow-hidden p-[var(--pad)]" style={{ ["--i" as string]: i }}>
            <div className="flex min-w-0 flex-col">
              <span className="text-[length:var(--fs-xs)] font-semibold text-[color:var(--meta)]">
                {DOMAIN_LABEL[e.domain]} · <span className="mono">{fmt(e.harvestedAt)}</span>
              </span>
              <span className="mt-1 text-[length:var(--fs-lg)] font-bold leading-snug tracking-[-0.02em]">{e.nameKo}</span>
              <span className="truncate text-[length:var(--fs-xs)] text-[color:var(--meta)]">{e.nameEn}</span>
              <dl className="mono mt-auto grid grid-cols-3 gap-2 pt-4 text-[length:var(--fs-xs)]">
                <div>
                  <dt className="text-[color:var(--meta)]">영상</dt>
                  <dd className="text-[length:var(--fs-lg)] font-bold text-[#0369a1]">{e.videoComposite}</dd>
                </div>
                <div>
                  <dt className="text-[color:var(--meta)]">글</dt>
                  <dd className="text-[length:var(--fs-lg)] font-bold text-[#9a5f00]">{e.textComposite}</dd>
                </div>
                <div>
                  <dt className="text-[color:var(--meta)]">괴리</dt>
                  <dd className={`text-[length:var(--fs-lg)] font-bold ${e.compositeGapScore >= 15 ? "text-[color:var(--neg)]" : ""}`}>{e.compositeGapScore}</dd>
                </div>
              </dl>
            </div>
            <div className="self-center rounded-xl bg-[color:var(--pocket)] p-2">
              <MiniRadar mini={e.mini} label={`${e.nameKo} 6축 영상·글 비교`} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
