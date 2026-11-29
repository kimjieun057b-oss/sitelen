import type { ScanStatus } from "@/lib/scan/types";
import { STATE_LABEL } from "@/lib/scan/check-labels";
import { cn } from "@/lib/utils";

export type { ScanStatus } from "@/lib/scan/types";

const GOOD_STATUSES: ScanStatus[] = ["improved"];

type StatusBadgeProps = {
  status: ScanStatus;
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const isGood = GOOD_STATUSES.includes(status);

  return (
    <span
      className={cn(
        "rounded-[5px] px-[7px] py-1 text-[9px] font-semibold",
        isGood
          ? "bg-[color-mix(in_oklch,var(--tone-green)_20%,transparent)] text-[color:color-mix(in_oklch,var(--tone-green)_70%,white_15%)]"
          : status === "unverifiable"
            ? "bg-muted text-muted-foreground"
            : "bg-[color-mix(in_oklch,var(--tone-yellow)_22%,transparent)] text-[color:color-mix(in_oklch,var(--tone-yellow)_75%,var(--tone-text)_10%)]",
      )}
    >
      {STATE_LABEL[status]}
    </span>
  );
}
