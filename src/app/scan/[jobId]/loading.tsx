import PageContainer from "@/components/layout/PageContainer";
import ScanProgress, { type ScanStep } from "@/components/domain/ScanProgress";

const steps: ScanStep[] = [
  { id: "validate-url", label: "URL 검증", state: "done" },
  { id: "run-tools", label: "검사 도구 실행", state: "in-progress" },
  { id: "normalize", label: "결과 정규화", state: "pending" },
  { id: "store", label: "결과 저장", state: "pending" },
];

export default function ScanDetailLoading() {
  return (
    <PageContainer>
      <ScanProgress targetUrl="https://example.com" steps={steps} />
    </PageContainer>
  );
}
