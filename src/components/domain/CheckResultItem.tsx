import { ChevronDown } from "lucide-react";
import StatusBadge from "@/components/domain/StatusBadge";
import { CATEGORY_LABEL, type CheckResult } from "@/lib/scan/types";
import { SEVERITY_BADGE_LABEL, getCheckTitle } from "@/lib/scan/check-labels";
import { cn } from "@/lib/utils";

export type { CheckResult } from "@/lib/scan/types";

const SEVERITY_BADGE_CLASSNAME: Record<CheckResult["severity"], string> = {
  high: "text-[color:color-mix(in_oklch,var(--tone-red)_60%,white_20%)] bg-[color-mix(in_oklch,var(--tone-red)_24%,transparent)]",
  medium:
    "text-[color:color-mix(in_oklch,var(--tone-yellow)_65%,var(--tone-text)_5%)] bg-[color-mix(in_oklch,var(--tone-yellow)_22%,transparent)]",
  low: "text-[color:color-mix(in_oklch,var(--tone-blue)_55%,white_15%)] bg-[color-mix(in_oklch,var(--tone-blue)_20%,transparent)]",
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type CheckResultItemProps = {
  result: CheckResult;
};

export default function CheckResultItem({ result }: CheckResultItemProps) {
  return (
    <li>
      <details className="issue-card group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-[15px] [&::-webkit-details-marker]:hidden">
          <span
            className={cn(
              "mt-0.5 min-w-[50px] shrink-0 rounded-[5px] px-1.5 py-1 text-center text-[9px] font-extrabold tracking-[0.04em]",
              SEVERITY_BADGE_CLASSNAME[result.severity],
            )}
          >
            {SEVERITY_BADGE_LABEL[result.severity]}
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block text-xs font-semibold text-foreground">
              {getCheckTitle(result)}
            </strong>
            <small className="mt-0.5 block text-[10px] text-muted-foreground">
              {CATEGORY_LABEL[result.category]} · {result.verificationMethod}
            </small>
          </div>
          <div className="hidden shrink-0 items-center gap-3 text-[10px] text-muted-foreground sm:flex">
            <span>권장 조치</span>
            <StatusBadge status={result.status} />
            <ChevronDown
              className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
              aria-hidden="true"
            />
          </div>
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 sm:hidden"
            aria-hidden="true"
          />
        </summary>

        <div className="issue-detail grid grid-cols-1 gap-3 p-[15px] sm:grid-cols-2 sm:pl-[77px]">
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              Observation / 관찰 근거
            </label>
            <p className="text-[11px] leading-relaxed text-foreground/90">{result.evidence}</p>
            <div className="evidence-block p-2.5">
              {result.verificationMethod} · {result.toolVersion}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              Recommendation / 권장 조치
            </label>
            <p className="text-[11px] leading-relaxed text-foreground/90">{result.recommendation}</p>
            <div className="evidence-block p-2.5">검증 시각: {formatTimestamp(result.timestamp)}</div>
          </div>
        </div>
      </details>
    </li>
  );
}
