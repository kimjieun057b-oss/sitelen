import Link from "next/link";
import StatusBadge, { type ScanStatus } from "@/components/domain/StatusBadge";

export type ScanHistoryEntry = {
  jobId: string;
  targetUrl: string;
  requestedAt: string;
  overallStatus: ScanStatus;
};

type ScanHistoryItemProps = {
  entry: ScanHistoryEntry;
};

export default function ScanHistoryItem({ entry }: ScanHistoryItemProps) {
  return (
    <li>
      <Link href={`/scan/${entry.jobId}`}>{entry.targetUrl}</Link>
      <time dateTime={entry.requestedAt}>{entry.requestedAt}</time>
      <StatusBadge status={entry.overallStatus} />
    </li>
  );
}
