"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { DOMAIN_LABEL } from "@/lib/axes";
import { chosung, isChosungOnly, matchCatalog, norm } from "@/lib/device-resolver";
import type { Domain } from "@/lib/types";
import { FOCUS_FLAG, OMNIBOX_ID } from "./ShortcutKey";

export interface ArchivedName {
  slug: string;
  nameKo: string;
  nameEn: string;
  domain: Domain;
  gap: number;
}

interface Suggestion {
  key: string;
  ko: string;
  en: string;
  domain: Domain;
  href: string;
  archived: boolean;
}

export function Omnibox({ archived, hot }: { archived: ArchivedName[]; hot: ArchivedName[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    try {
      if (sessionStorage.getItem(FOCUS_FLAG)) {
        sessionStorage.removeItem(FOCUS_FLAG);
        inputRef.current?.focus();
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  const suggestions = useMemo<Suggestion[]>(() => {
    const raw = q.trim();
    if (!raw) return [];
    const bySlug = new Map(archived.map((a) => [a.slug, a]));
    const out: Suggestion[] = [];
    const n = norm(raw);
    const cho = isChosungOnly(raw);
    for (const a of archived) {
      const hit = cho ? norm(chosung(a.nameKo)).startsWith(n) : norm(a.nameKo).includes(n) || norm(a.nameEn).includes(n);
      if (hit) out.push({ key: a.slug, ko: a.nameKo, en: a.nameEn, domain: a.domain, href: `/device/${a.slug}`, archived: true });
    }
    for (const { entry } of matchCatalog(raw).slice(0, 8)) {
      const slug = entry.en.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      if (out.some((o) => o.key === slug)) continue;
      out.push({
        key: slug,
        ko: entry.ko,
        en: entry.en,
        domain: entry.domain,
        href: bySlug.has(slug) ? `/device/${slug}` : `/search?q=${encodeURIComponent(entry.ko)}`,
        archived: bySlug.has(slug),
      });
    }
    return out.slice(0, 7);
  }, [q, archived]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const submit = () => {
    const raw = q.trim();
    if (!raw) return;
    const s = suggestions[active];
    if (open && s) return go(s.href);
    go(`/search?q=${encodeURIComponent(raw)}`);
  };

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,58rem)]">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="group flex items-center gap-2 rounded-2xl border hairline bg-white p-2 pl-5 shadow-[0_24px_60px_-40px_rgba(17,19,21,0.45)] transition-[border-color,box-shadow] duration-300 focus-within:border-[color:var(--line-strong)] focus-within:shadow-[0_28px_70px_-36px_rgba(17,19,21,0.5)]"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-[1.1em] shrink-0 text-[color:var(--meta)]" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="8.5" cy="8.5" r="5.75" />
          <path d="m13 13 4.25 4.25" strokeLinecap="round" />
        </svg>
        <input
          id={OMNIBOX_ID}
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, Math.max(suggestions.length - 1, 0)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="기기 이름을 아무렇게나 입력하세요 — 소니 xm5, 리코 gr3x, ㅁㅂㅍㄹ"
          aria-label="판독할 기기 이름"
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-3 text-[length:var(--fs-lg)] font-medium text-[color:var(--ink)] outline-none placeholder:text-[color:var(--meta)] placeholder:font-normal"
        />
        <button
          type="submit"
          className="press shrink-0 rounded-xl bg-[color:var(--ink)] px-5 py-3 text-[length:var(--fs-sm)] font-bold text-white hover:bg-[#23272c]"
        >
          실시간 판독
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="rise absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border hairline bg-white p-1.5 shadow-[0_30px_70px_-30px_rgba(17,19,21,0.4)]"
        >
          {suggestions.map((s, i) => (
            <li key={s.key} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(s.href)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left transition-colors duration-150 ${i === active ? "bg-[color:var(--bg)]" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[length:var(--fs-base)] font-semibold">{s.ko}</span>
                  <span className="block truncate text-[length:var(--fs-xs)] text-[color:var(--meta)]">
                    {s.en} · {DOMAIN_LABEL[s.domain]}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[length:var(--fs-xs)] font-semibold ${s.archived ? "bg-[color:var(--ink)] text-white" : "border hairline text-[color:var(--ink-2)]"}`}
                >
                  {s.archived ? "실측 리포트" : "실시간 수집"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {hot.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-[length:var(--fs-xs)] font-semibold text-[color:var(--meta)]">괴리 큰 실측 기기</span>
          {hot.map((h) => (
            <Link
              key={h.slug}
              href={`/device/${h.slug}`}
              className="press inline-flex items-center gap-1.5 rounded-full border hairline bg-white px-3 py-1 text-[length:var(--fs-xs)] font-semibold text-[color:var(--ink-2)] hover:border-[color:var(--line-strong)]"
            >
              {h.nameKo}
              <span className="mono text-[color:var(--neg)]">Δ{h.gap}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
