import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ETAG_DIR = path.join(process.cwd(), ".cache", "http-etag");
const BREAKER_MS = 10 * 60 * 1000;
const breaker = new Map<string, number>();
const memo = new Map<string, { at: number; body: string }>();
const MEMO_TTL = 10 * 60 * 1000;

export class SourceBlockedError extends Error {
  constructor(public host: string, public status: number | "open") {
    super(`source ${host} blocked (${status})`);
  }
}

export function breakerOpen(url: string): boolean {
  const until = breaker.get(new URL(url).host);
  return !!until && until > Date.now();
}

interface FetchOpts {
  timeoutMs: number;
  headers?: Record<string, string>;
}

async function rawFetch(url: string, opts: FetchOpts, extra: Record<string, string> = {}) {
  const host = new URL(url).host;
  if (breakerOpen(url)) throw new SourceBlockedError(host, "open");
  const res = await fetch(url, {
    headers: {
      "User-Agent": BROWSER_UA,
      "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
      ...opts.headers,
      ...extra,
    },
    signal: AbortSignal.timeout(opts.timeoutMs),
    cache: "no-store",
  });
  if (res.status === 429 || res.status === 403) {
    breaker.set(host, Date.now() + BREAKER_MS);
    throw new SourceBlockedError(host, res.status);
  }
  return res;
}

/** RAM-only fetch with a short in-process memo. Body never touches disk. */
export async function fetchText(url: string, opts: FetchOpts): Promise<string> {
  const hit = memo.get(url);
  if (hit && Date.now() - hit.at < MEMO_TTL) return hit.body;
  const res = await rawFetch(url, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const body = await res.text();
  memo.set(url, { at: Date.now(), body });
  if (memo.size > 200) memo.delete(memo.keys().next().value as string);
  return body;
}

interface EtagEntry<T> {
  etag?: string;
  lastModified?: string;
  fetchedAt: number;
  data: T;
}

/**
 * Conditional fetch whose on-disk cache stores only the *derived* fact records,
 * never the response body (clean-room: source wording is discarded after parse).
 */
export async function fetchDerived<T>(
  url: string,
  cacheKey: string,
  parse: (body: string) => T,
  opts: FetchOpts & { freshMs: number },
): Promise<T> {
  const file = path.join(ETAG_DIR, createHash("sha1").update(`${cacheKey}|${url}`).digest("hex") + ".json");
  let cached: EtagEntry<T> | null = null;
  try {
    cached = JSON.parse(await readFile(file, "utf8")) as EtagEntry<T>;
  } catch {
    cached = null;
  }
  if (cached && Date.now() - cached.fetchedAt < opts.freshMs) return cached.data;
  const cond: Record<string, string> = {};
  if (cached?.etag) cond["If-None-Match"] = cached.etag;
  if (cached?.lastModified) cond["If-Modified-Since"] = cached.lastModified;
  const res = await rawFetch(url, opts, cond);
  if (res.status === 304 && cached) {
    cached.fetchedAt = Date.now();
    await persist(file, cached);
    return cached.data;
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const data = parse(await res.text());
  await persist(file, {
    etag: res.headers.get("etag") ?? undefined,
    lastModified: res.headers.get("last-modified") ?? undefined,
    fetchedAt: Date.now(),
    data,
  });
  return data;
}

async function persist(file: string, entry: unknown) {
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(entry));
  } catch {
    // read-only filesystem (serverless): cache is an optimisation only
  }
}
