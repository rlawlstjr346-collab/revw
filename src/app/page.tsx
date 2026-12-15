import { ArchiveGrid } from "@/components/ArchiveGrid";
import { Leaderboard } from "@/components/Leaderboard";
import { Omnibox, type ArchivedName } from "@/components/Omnibox";
import { readManifest } from "@/lib/snapshot-store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { devices } = await readManifest();
  const archived: ArchivedName[] = devices.map((d) => ({ slug: d.slug, nameKo: d.nameKo, nameEn: d.nameEn, domain: d.domain, gap: d.compositeGapScore }));
  const hot = [...archived].sort((a, b) => b.gap - a.gap).slice(0, 5);
  const videos = devices.reduce((a, d) => a + d.videos, 0);
  const texts = devices.reduce((a, d) => a + d.textDocs, 0);

  return (
    <>
      <section className="pt-[calc(var(--gap)*3)] text-center">
        <p className="eyebrow rise">YouTube · 네이버 블로그 · Hacker News · Lemmy · Discourse</p>
        <h1 className="rise mx-auto mt-3 max-w-[24ch] text-[length:var(--fs-3xl)] font-extrabold leading-[1.08] tracking-[-0.045em]" style={{ ["--i" as string]: 1 }}>
          리뷰 영상이 말한 것과 <span className="sm:whitespace-nowrap">실제로 쓴 사람이 말한 것</span>
        </h1>
        <p className="rise mx-auto mt-4 max-w-[52ch] text-[length:var(--fs-lg)] text-[color:var(--ink-2)]" style={{ ["--i" as string]: 2 }}>
          아무 기기나 입력하면 그 순간 공개 리뷰를 수집해 6개 평가 축별로 영상과 실사용 글의 점수 격차를 계산합니다.
        </p>
        <div className="rise mt-8" style={{ ["--i" as string]: 3 }}>
          <Omnibox archived={archived} hot={hot} />
        </div>
        {devices.length > 0 && (
          <p className="mono mt-6 text-[length:var(--fs-xs)] text-[color:var(--meta)]">
            누적 실측 {devices.length}종 · 영상 {videos}편 · 실사용 글 {texts}건
          </p>
        )}
      </section>
      <Leaderboard entries={devices} />
      <ArchiveGrid entries={devices} />
    </>
  );
}
