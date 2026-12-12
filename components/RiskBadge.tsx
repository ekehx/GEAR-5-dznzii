import { LEVEL_META } from "@/lib/levels";
import type { RiskLevel } from "@/lib/score";

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const meta = LEVEL_META[level];
  return (
    <span
      className={`inline-flex w-fit items-center gap-2 self-start rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ring-1 ${
        level === "HIGH" || level === "EXTREME" ? "fx-badge-hot" : "fx-badge"
      } ${meta.chip}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {level}
      {score != null ? <span className="font-mono tracking-normal">{score}</span> : null}
    </span>
  );
}
