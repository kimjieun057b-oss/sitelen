import { Lightbulb } from "lucide-react";
import CategoryScoreCard from "@/components/domain/CategoryScoreCard";
import { getScoreTier } from "@/lib/score";
import { getCheckTitle, sortBySeverity } from "@/lib/scan/check-labels";
import { CATEGORY_LABEL, type CategoryResult, type CheckResult } from "@/lib/scan/types";

export type { CategoryResult } from "@/lib/scan/types";

const RING_RADIUS = 65;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

type ScanResultSummaryProps = {
  results: CategoryResult[];
  checkResults: CheckResult[];
};

export default function ScanResultSummary({ results, checkResults }: ScanResultSummaryProps) {
  const overallScore = Math.round(
    results.reduce((sum, result) => sum + result.score, 0) / results.length,
  );
  const overallTier = getScoreTier(overallScore);
  const dashOffset = RING_CIRCUMFERENCE * (1 - Math.min(100, Math.max(0, overallScore)) / 100);

  const worstCategory = [...results].sort((a, b) => a.score - b.score)[0];
  const topIssue = worstCategory
    ? sortBySeverity(checkResults.filter((c) => c.category === worstCategory.category))[0]
    : undefined;

  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[300px_1fr]">
      <div className="panel flex min-h-[248px] flex-col items-center justify-center p-[22px]">
        <span className="text-[11px] font-semibold tracking-[0.04em] text-muted-foreground">
          OVERALL HEALTH SCORE
        </span>
        <div className="score-ring relative my-4 size-[148px]">
          <svg viewBox="0 0 150 150">
            <defs>
              <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--tone-blue)" />
                <stop offset="1" stopColor="var(--tone-cyan)" />
              </linearGradient>
            </defs>
            <circle className="track" cx="75" cy="75" r={RING_RADIUS} />
            <circle
              className="progress"
              cx="75"
              cy="75"
              r={RING_RADIUS}
              stroke="url(#scoreGrad)"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <strong className="text-[42px] leading-none tracking-[-0.06em] text-foreground tabular-nums">
              {overallScore}
            </strong>
            <small className="mt-1 text-[10px] text-muted-foreground">/ 100</small>
          </div>
        </div>
        <span className={`text-xs font-bold ${overallTier.textClassName}`}>{overallTier.label}</span>
        <span className="mt-1.5 text-[10px] text-muted-foreground">
          {results.length}개 영역 · {checkResults.length}개 항목 발견
        </span>
      </div>

      <div className="panel p-5">
        <div className="mb-4.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Category overview</h3>
          <span className="text-[10px] text-muted-foreground">각 영역별 진단 점수</span>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {results.map((result) => (
            <li key={result.category}>
              <CategoryScoreCard {...result} />
            </li>
          ))}
        </ul>

        {worstCategory && topIssue && (
          <div className="insight-card mt-3.5 flex gap-2.5 p-3.5">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-[color:color-mix(in_oklch,var(--tone-yellow)_75%,var(--tone-text)_5%)]" aria-hidden="true" />
            <div>
              <strong className="text-[11px] text-[color:color-mix(in_oklch,var(--tone-yellow)_80%,var(--tone-text)_8%)]">
                가장 먼저 개선할 영역은 {CATEGORY_LABEL[worstCategory.category]}입니다.
              </strong>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{getCheckTitle(topIssue)} — {topIssue.recommendation}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
