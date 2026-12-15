import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { readManifest } from "@/lib/snapshot-store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { devices, updatedAt } = await readManifest();
  return [
    { url: `${SITE_URL}/`, lastModified: updatedAt, changeFrequency: "daily", priority: 1 },
    ...devices.map((d) => ({ url: `${SITE_URL}/device/${d.slug}`, lastModified: d.harvestedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
