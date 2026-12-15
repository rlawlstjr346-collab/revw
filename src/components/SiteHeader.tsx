import Link from "next/link";
import { ShortcutKey } from "./ShortcutKey";

export function SiteHeader({ count }: { count: number }) {
  return (
    <header
      className="fixed inset-x-0 top-0 z-40 border-b hairline bg-[color:var(--bg)]/90 backdrop-blur-md"
      style={{ height: "var(--header-h)" }}
    >
      <div className="wrap flex h-full items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="shrink-0 text-[length:var(--fs-xl)] leading-none text-[#111315]"
            style={{ fontFamily: "var(--font-jakarta)", fontWeight: 800, letterSpacing: "-0.045em" }}
            aria-label="revw 홈"
          >
            revw
          </Link>
          <span aria-hidden className="h-[1.1em] w-px shrink-0 bg-[color:var(--line-strong)] text-[length:var(--fs-sm)] max-sm:hidden" />
          <p className="truncate text-[length:var(--fs-sm)] font-medium text-[color:var(--ink-2)] max-sm:hidden">
            영상 리뷰 × 실사용 글 여론 격차 판독
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/#leaderboard"
            className="press rounded-full border hairline bg-white px-3 py-1 text-[length:var(--fs-xs)] font-semibold text-[color:var(--ink-2)]"
          >
            실측 아카이브 <span className="mono text-[color:var(--ink)]">{count}</span>종
          </Link>
          <ShortcutKey />
        </div>
      </div>
    </header>
  );
}
