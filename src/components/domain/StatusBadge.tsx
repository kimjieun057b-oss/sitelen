import { Badge } from "@/components/ui/badge";

export type ScanStatus = "found" | "improved" | "unresolved" | "unverifiable";

const STATUS_LABEL: Record<ScanStatus, string> = {
  found: "문제 발견",
  improved: "개선됨",
  unresolved: "미해결",
  unverifiable: "검증 불가",
};

const STATUS_CLASSNAME: Record<ScanStatus, string> = {
  found: "border-amber-200 bg-amber-50 text-amber-800",
  improved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  unresolved: "border-red-200 bg-red-50 text-red-800",
  unverifiable: "border-border bg-muted text-muted-foreground",
};

type StatusBadgeProps = {
  status: ScanStatus;
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <Badge variant="outline" className={STATUS_CLASSNAME[status]}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
