"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

export const OMNIBOX_ID = "omnibox";
export const FOCUS_FLAG = "revw:focus-omnibox";

export function ShortcutKey() {
  const router = useRouter();
  const focus = useCallback(() => {
    const el = document.getElementById(OMNIBOX_ID) as HTMLInputElement | null;
    if (el) {
      el.focus();
      el.select();
      return;
    }
    try {
      sessionStorage.setItem(FOCUS_FLAG, "1");
    } catch {
      /* storage unavailable */
    }
    router.push("/");
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  return (
    <button
      type="button"
      onClick={focus}
      className="press mono rounded-md border hairline bg-white px-2 py-1 text-[length:var(--fs-xs)] font-medium text-[color:var(--ink-2)]"
      aria-label="검색창으로 이동 (Command K)"
      aria-keyshortcuts="Meta+K Control+K"
    >
      ⌘K
    </button>
  );
}
