import SectionHeading from "@/components/common/SectionHeading";
import CategoryScoreCard, { type ScanCategory } from "@/components/domain/CategoryScoreCard";

export type CategoryResult = {
  category: ScanCategory;
  label: string;
  score: number;
  summary: string;
};

type ScanResultSummaryProps = {
  results: CategoryResult[];
};

export default function ScanResultSummary({ results }: ScanResultSummaryProps) {
  return (
    <section aria-labelledby="scan-summary-heading">
      <SectionHeading
        id="scan-summary-heading"
        title="진단 결과 요약"
        description="영역별 점수와 상태를 확인하세요."
      />
      <ul>
        {results.map((result) => (
          <li key={result.category}>
            <CategoryScoreCard {...result} />
          </li>
        ))}
      </ul>
    </section>
  );
}
