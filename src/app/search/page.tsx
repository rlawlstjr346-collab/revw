import type { Metadata } from "next";
import { Suspense } from "react";
import { readManifest } from "@/lib/snapshot-store";
import { SearchClient } from "./SearchClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "실시간 판독", robots: { index: false } };

export default async function SearchPage() {
  const { devices } = await readManifest();
  const suggestions = devices.slice(0, 6).map((d) => ({ slug: d.slug, nameKo: d.nameKo }));
  return (
    <Suspense fallback={null}>
      <SearchClient suggestions={suggestions} />
    </Suspense>
  );
}
