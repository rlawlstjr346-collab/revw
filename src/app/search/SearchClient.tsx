"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LiveReport, type Suggest } from "@/components/report/LiveReport";

export function SearchClient({ suggestions }: { suggestions: Suggest[] }) {
  const q = (useSearchParams().get("q") ?? "").trim();
  if (!q) {
    return (
      <div className="card p-[var(--pad)]">
        <p className="text-[length:var(--fs-lg)] font-semibold">판독할 기기 이름이 비어 있어요.</p>
        <Link href="/" className="mt-3 inline-block font-bold underline underline-offset-4">
          검색창으로 돌아가기
        </Link>
      </div>
    );
  }
  return <LiveReport key={q} query={q} autoStart suggestions={suggestions} />;
}
