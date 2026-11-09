import PageContainer from "@/components/layout/PageContainer";
import SectionHeading from "@/components/common/SectionHeading";
import ScanResultSummary, { type CategoryResult } from "@/components/domain/ScanResultSummary";
import CheckResultList from "@/components/domain/CheckResultList";
import type { CheckResult } from "@/components/domain/CheckResultItem";
import ReportDownloadButton from "@/components/domain/ReportDownloadButton";

const sampleCategoryResults: CategoryResult[] = [
  { category: "performance", label: "성능", score: 78, summary: "LCP 개선이 필요합니다." },
  { category: "seo", label: "기본 SEO", score: 85, summary: "일부 페이지에 meta description이 없습니다." },
  { category: "accessibility", label: "접근성", score: 90, summary: "이미지 대체 텍스트가 일부 누락되었습니다." },
  { category: "security", label: "보안", score: 70, summary: "일부 보안 헤더가 설정되지 않았습니다." },
  { category: "aeo", label: "AEO/GEO", score: 65, summary: "콘텐츠 구조화가 제한적입니다." },
];

const sampleCheckResults: CheckResult[] = [
  {
    checkId: "seo-meta-description",
    category: "기본 SEO",
    severity: "중간",
    evidence: "3개 페이지에서 meta description 태그를 찾지 못했습니다.",
    recommendation: "각 페이지에 고유한 meta description을 추가하세요.",
    status: "found",
    verificationMethod: "정적 HTML 파싱",
  },
  {
    checkId: "a11y-image-alt",
    category: "접근성",
    severity: "높음",
    evidence: "이미지 12개 중 4개에 alt 속성이 없습니다.",
    recommendation: "모든 이미지에 의미 있는 대체 텍스트를 추가하세요.",
    status: "unresolved",
    verificationMethod: "axe-core",
  },
  {
    checkId: "security-headers",
    category: "보안",
    severity: "중간",
    evidence: "Content-Security-Policy 헤더가 응답에 없습니다.",
    recommendation: "서버 설정에서 CSP 헤더를 추가하세요.",
    status: "unverifiable",
    verificationMethod: "HTTP 헤더 검사",
  },
];

export default async function ScanDetailPage({ params }: PageProps<"/scan/[jobId]">) {
  const { jobId } = await params;

  return (
    <PageContainer>
      <SectionHeading
        id="scan-detail-heading"
        title={`진단 결과 - ${jobId}`}
        description="근거와 권장 조치, 검증 방법을 함께 확인하세요."
      />
      <ScanResultSummary results={sampleCategoryResults} />
      <section aria-labelledby="check-list-heading">
        <SectionHeading id="check-list-heading" title="세부 검사 결과" />
        <CheckResultList results={sampleCheckResults} />
      </section>
      <ReportDownloadButton reportUrl={`/api/scan/${jobId}/report`} />
    </PageContainer>
  );
}
