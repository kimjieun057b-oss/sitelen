import SectionHeading from "@/components/common/SectionHeading";
import EmptyState from "@/components/common/EmptyState";
import ScanHistoryItem, { type ScanHistoryEntry } from "@/components/domain/ScanHistoryItem";

export type { ScanHistoryEntry };

type ScanHistoryListProps = {
  entries: ScanHistoryEntry[];
};

export default function ScanHistoryList({ entries }: ScanHistoryListProps) {
  return (
    <section aria-labelledby="scan-history-heading">
      <SectionHeading
        id="scan-history-heading"
        title="최근 진단 이력"
        description="이전에 진단한 웹사이트 목록입니다."
      />
      {entries.length === 0 ? (
        <EmptyState
          title="진단 이력이 없습니다"
          description="URL을 입력해 첫 진단을 시작해보세요."
        />
      ) : (
        <ul>
          {entries.map((entry) => (
            <ScanHistoryItem key={entry.jobId} entry={entry} />
          ))}
        </ul>
      )}
    </section>
  );
}
