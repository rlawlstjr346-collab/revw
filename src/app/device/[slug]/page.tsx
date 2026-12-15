import type { Metadata } from "next";
import { LiveReport } from "@/components/report/LiveReport";
import { readManifest, readSnapshot } from "@/lib/snapshot-store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = await readSnapshot(slug);
  const name = s ? `${s.device.canonicalNameKo}` : slug.replace(/-/g, " ");
  const title = `${name} 실사용 후기·단점·유튜브 여론 비교`;
  return {
    title,
    description: s
      ? `${s.device.canonicalNameKo}(${s.device.canonicalNameEn}) 영상 리뷰 ${s.videoComposite}점 vs 실사용 글 ${s.textComposite}점. ${s.verdict}`
      : `${name}의 유튜브 리뷰와 실사용 글을 실시간으로 수집해 여론 격차를 판독합니다.`,
    alternates: { canonical: `/device/${slug}` },
    openGraph: { title: `${title} | revw`, type: "article" },
  };
}

export default async function DevicePage({ params }: Props) {
  const { slug } = await params;
  const [snapshot, manifest] = await Promise.all([readSnapshot(slug), readManifest()]);
  const suggestions = manifest.devices.slice(0, 6).map((d) => ({ slug: d.slug, nameKo: d.nameKo }));
  const query = snapshot ? snapshot.device.canonicalNameKo : slug.replace(/-/g, " ");
  return <LiveReport key={slug} query={query} initial={snapshot} autoStart={!snapshot} suggestions={suggestions} />;
}
