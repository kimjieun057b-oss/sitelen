"use client";

import { useMemo, useState, type ReactNode } from "react";
import EmptyState from "@/components/common/EmptyState";
import CheckResultItem, { type CheckResult } from "@/components/domain/CheckResultItem";
import { SEVERITY_FILTER_LABEL, sortBySeverity } from "@/lib/scan/check-labels";
import type { ScanSeverity } from "@/lib/scan/types";

type SeverityFilter = "all" | ScanSeverity;
const SEVERITY_ORDER: ScanSeverity[] = ["high", "medium", "low"];

type CheckResultListProps = {
  results: CheckResult[];
};

export default function CheckResultList({ results }: CheckResultListProps) {
  const [filter, setFilter] = useState<SeverityFilter>("all");

  const sorted = useMemo(() => sortBySeverity(results), [results]);
  const counts = useMemo(() => {
    const byLevel: Record<ScanSeverity, number> = { high: 0, medium: 0, low: 0 };
    for (const result of results) byLevel[result.severity] += 1;
    return byLevel;
  }, [results]);

  const filtered = filter === "all" ? sorted : sorted.filter((r) => r.severity === filter);

  if (results.length === 0) {
    return (
      <EmptyState
        title="표시할 검사 결과가 없습니다"
        description="진단이 완료되면 결과가 이곳에 표시됩니다."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="심각도로 필터링">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
          전체 {results.length}
        </FilterChip>
        {SEVERITY_ORDER.map((severity) => (
          <FilterChip key={severity} active={filter === severity} onClick={() => setFilter(severity)}>
            {SEVERITY_FILTER_LABEL[severity]} {counts[severity]}
          </FilterChip>
        ))}
      </div>

      <ul className="flex flex-col gap-2">
        {filtered.map((result) => (
          <CheckResultItem key={result.checkId} result={result} />
        ))}
      </ul>

      <div className="mt-1 flex flex-wrap gap-3.5 text-[9px] text-muted-foreground">
        <LegendDot tone="var(--tone-red)" label="심각도 높음" />
        <LegendDot tone="var(--tone-yellow)" label="주의 필요" />
        <LegendDot tone="var(--tone-blue)" label="참고 정보" />
        <span>판정 상태는 심각도와 별도 관리됩니다.</span>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="filter-chip rounded-lg px-2.5 py-1.5 font-medium"
    >
      {children}
    </button>
  );
}

function LegendDot({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <i className="inline-block size-1.5 rounded-full" style={{ background: tone }} aria-hidden="true" />
      {label}
    </span>
  );
}
