import { GAP_ALERT } from "@/lib/cleanroom-compiler";

/** 실사용 글 ●━━━● 영상 리뷰 — two dots on a 0–100 track joined by the gap segment. */
export function SpreadBar({ text, video, compact = false }: { text: number; video: number; compact?: boolean }) {
  const lo = Math.min(text, video);
  const hi = Math.max(text, video);
  const alert = hi - lo >= GAP_ALERT;
  return (
    <div className="w-full" role="img" aria-label={`실사용 글 ${text}점, 영상 리뷰 ${video}점, 격차 ${Math.abs(video - text)}pt`}>
      <div className="relative h-4">
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[color:var(--line-strong)]" />
        <div
          className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full"
          style={{ left: `${lo}%`, width: `${hi - lo}%`, background: alert ? "var(--vermilion)" : "#9aa3ae" }}
        />
        <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[color:var(--amber)] shadow" style={{ left: `${text}%` }} />
        <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[color:var(--cyan)] shadow" style={{ left: `${video}%` }} />
      </div>
      {!compact && (
        <div className="mono mt-1 flex justify-between text-[length:var(--fs-xs)] text-[color:var(--meta)]">
          <span>
            <span className="text-[#9a5f00]">글 {text}</span>
          </span>
          <span>
            <span className="text-[#0369a1]">영상 {video}</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function polygon(values: number[], r: number, cx: number, cy: number): string {
  return values
    .map((v, i) => {
      const a = (Math.PI * 2 * i) / values.length - Math.PI / 2;
      const rr = (Math.max(0, Math.min(100, v)) / 100) * r;
      return `${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`;
    })
    .join(" ");
}

export function MiniRadar({ mini, label }: { mini: { label: string; video: number; text: number }[]; label: string }) {
  const n = mini.length;
  return (
    <svg viewBox="0 0 120 120" className="h-auto w-full" role="img" aria-label={label}>
      {[1, 0.5].map((k) => (
        <polygon key={k} points={polygon(Array(n).fill(100 * k), 48, 60, 60)} fill="none" stroke="rgba(255,255,255,0.12)" />
      ))}
      <polygon points={polygon(mini.map((m) => m.text), 48, 60, 60)} fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="1.5" />
      <polygon points={polygon(mini.map((m) => m.video), 48, 60, 60)} fill="rgba(56,189,248,0.18)" stroke="#38BDF8" strokeWidth="1.5" />
    </svg>
  );
}
