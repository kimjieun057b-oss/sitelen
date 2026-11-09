import EmptyState from "@/components/common/EmptyState";
import CheckResultItem, { type CheckResult } from "@/components/domain/CheckResultItem";

type CheckResultListProps = {
  results: CheckResult[];
};

export default function CheckResultList({ results }: CheckResultListProps) {
  if (results.length === 0) {
    return (
      <EmptyState
        title="표시할 검사 결과가 없습니다"
        description="진단이 완료되면 결과가 이곳에 표시됩니다."
      />
    );
  }

  return (
    <ul>
      {results.map((result) => (
        <CheckResultItem key={result.checkId} result={result} />
      ))}
    </ul>
  );
}
