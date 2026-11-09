import Link from "next/link";
import SectionHeading from "@/components/common/SectionHeading";
import PageContainer from "@/components/layout/PageContainer";
import ScanUrlForm from "@/components/domain/ScanUrlForm";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import EvidenceMarquee, { type EvidenceItem } from "@/components/domain/EvidenceMarquee";
import CheckCoverageGrid, { type CheckCoverageItem } from "@/components/domain/CheckCoverageGrid";
import FeatureScopeSection from "@/components/domain/FeatureScopeSection";
import type { FeatureScope } from "@/components/domain/FeatureScopeCard";

const evidenceItems: EvidenceItem[] = [
  { id: "lcp", metric: "LCP 2.4s", verdict: "개선 필요", tone: "warning" },
  { id: "meta", metric: "meta description 누락", verdict: "3개 페이지", tone: "warning" },
  { id: "csp", metric: "CSP 헤더 없음", verdict: "검증 불가", tone: "neutral" },
  { id: "alt", metric: "alt 텍스트 누락", verdict: "4/12", tone: "warning" },
  { id: "lighthouse", metric: "Lighthouse 성능", verdict: "78점", tone: "success" },
  { id: "robots", metric: "robots.txt", verdict: "정상", tone: "success" },
  { id: "canonical", metric: "canonical 태그", verdict: "없음", tone: "warning" },
  { id: "schema", metric: "구조화 데이터", verdict: "미검출", tone: "neutral" },
];

const checkCoverageItems: CheckCoverageItem[] = [
  {
    id: "perf-lighthouse",
    category: "성능",
    name: "Lighthouse 성능 지표",
    description: "로딩 속도와 상호작용 지연을 핵심 지표로 측정합니다.",
  },
  {
    id: "perf-resource",
    category: "성능",
    name: "이미지, 리소스 최적화",
    description: "큰 이미지와 불필요한 리소스를 찾아 개선 후보로 표시합니다.",
  },
  {
    id: "seo-meta",
    category: "기본 SEO",
    name: "Title, Description, Canonical",
    description: "검색 결과에 노출되는 핵심 메타 정보를 확인합니다.",
  },
  {
    id: "seo-sitemap",
    category: "기본 SEO",
    name: "Robots, Sitemap, 구조화 데이터",
    description: "크롤러가 페이지를 올바르게 찾고 이해하는지 점검합니다.",
  },
  {
    id: "a11y-axe",
    category: "접근성",
    name: "axe-core 자동 검사",
    description: "자동화된 접근성 규칙 위반 항목을 근거와 함께 수집합니다.",
  },
  {
    id: "a11y-alt",
    category: "접근성",
    name: "이미지 대체 텍스트, 폼 레이블",
    description: "스크린 리더 사용자가 콘텐츠를 이해할 수 있는지 확인합니다.",
  },
  {
    id: "sec-https",
    category: "보안",
    name: "HTTPS, 보안 헤더",
    description: "전송 구간 암호화와 주요 보안 헤더 설정 여부를 검사합니다.",
  },
  {
    id: "sec-cookie",
    category: "보안",
    name: "공개 설정, 쿠키 관찰",
    description: "의도치 않게 노출된 설정과 쿠키 속성을 관찰합니다.",
  },
  {
    id: "aeo-structure",
    category: "AEO/GEO",
    name: "콘텐츠 구조, 명확한 답변",
    description: "질문에 바로 답하는 콘텐츠 구조인지 휴리스틱으로 살펍니다.",
  },
  {
    id: "aeo-crawler",
    category: "AEO/GEO",
    name: "크롤러 접근성, 출처 단서",
    description: "AI 크롤러 접근 가능 여부와 출처 신호를 함께 확인합니다.",
  },
];

const featureScopes: FeatureScope[] = [
  {
    id: "free",
    eyebrow: "지금 제공",
    name: "무료 검사 범위",
    statPrefix: "제공 범위",
    stat: "5개 영역 진단",
    description: "URL 하나로 성능, SEO, 접근성, 보안, AEO를 로그인 없이 진단합니다.",
    features: [
      "Lighthouse 성능 지표",
      "axe-core 접근성 검사",
      "보안 헤더 점검",
      "근거와 판정 상태 확인",
      "Markdown 보고서 다운로드",
    ],
    available: true,
    primaryLabel: "무료로 진단 시작",
    secondaryCta: { label: "검사 항목 보기", href: "#checks" },
  },
  {
    id: "ai-report",
    eyebrow: "Phase 4 예정",
    name: "AI 분석 리포트",
    statPrefix: "제공 형태",
    stat: "우선순위 자동 해석",
    description: "AI가 진단 결과를 해석하고 우선순위를 설명하되, 원본 증거는 항상 함께 남깁니다.",
    features: [
      "근거와 AI 설명을 분리 저장",
      "영역별 우선순위 요약",
      "Provider adapter로 모델 교체",
      "API 키는 서버에서만 보관",
    ],
    available: false,
    primaryLabel: "Phase 4 예정",
    secondaryCta: { label: "샘플 리포트 보기", href: "/scan/sample" },
  },
  {
    id: "github",
    eyebrow: "Phase 6 예정",
    name: "GitHub 저장소 연동",
    statPrefix: "제공 형태",
    stat: "브랜치 · PR 기반 검토",
    description: "최소 권한으로 저장소를 연결하고, 별도 브랜치에서 변경한 뒤 diff와 테스트 결과를 검토합니다.",
    features: [
      "GitHub App 최소 권한 연결",
      "브랜치 생성과 PR 초안",
      "빌드 · 테스트 · 재진단 게이트",
      "승인 전 자동 병합 금지",
    ],
    available: false,
    primaryLabel: "Phase 6 예정",
    secondaryCta: { label: "검사 항목 보기", href: "#checks" },
  },
];

export default function HomePage() {
  return (
    <>
      <section id="scan" aria-labelledby="hero-heading" className="relative overflow-hidden">
        <span className="ambient-blob -top-32 left-1/4 size-[32rem] bg-primary/20" aria-hidden="true" />
        <span className="ambient-blob top-10 -right-24 size-[24rem] bg-sky-300/30" aria-hidden="true" />

        <PageContainer>
          <div className="relative flex flex-col items-center gap-8 py-24 text-center sm:py-32">
            <Badge variant="outline" className="rounded-full border-primary/30 bg-primary/5 px-4 py-1.5 text-primary">
              무료 · 비로그인으로 바로 진단
            </Badge>
            <SectionHeading
              id="hero-heading"
              size="lg"
              align="center"
              title={
                <>
                  진단은 추측이 아니라
                  <br />
                  증거여야 합니다.
                </>
              }
              description="URL 하나로 성능, SEO, 접근성, 보안, AEO를 진단합니다. AI가 제안한 코드 수정은 적용 전에 테스트로 다시 검증합니다."
            />
            <div className="glass-panel w-full max-w-2xl rounded-full p-2">
              <ScanUrlForm />
            </div>
            <Link href="#checks" className={buttonVariants({ variant: "link" })}>
              검사 항목 모두 보기
            </Link>
          </div>

          <div className="relative -mt-6 pb-20 sm:pb-28">
            <div className="glass-panel rounded-3xl p-6 sm:p-8">
              <p className="mb-4 text-sm font-medium text-muted-foreground">진단 미리보기</p>
              <EvidenceMarquee items={evidenceItems} />
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer>
        <section
          id="checks"
          aria-labelledby="checks-heading"
          className="flex flex-col gap-10 border-t border-border py-20 sm:py-28"
        >
          <SectionHeading
            id="checks-heading"
            title={
              <>
                검사하는 모든 항목에
                <br />
                근거를 남깁니다.
              </>
            }
          />
          <div className="flex flex-wrap gap-4">
            <Link href="#scan" className={cn(buttonVariants({ variant: "default" }), "rounded-full")}>
              지금 진단하기
            </Link>
            <Link href="/scan/sample" className={cn(buttonVariants({ variant: "ghost" }), "rounded-full")}>
              샘플 리포트 보기
            </Link>
          </div>
          <CheckCoverageGrid items={checkCoverageItems} />
        </section>
      </PageContainer>

      <PageContainer>
        <FeatureScopeSection scopes={featureScopes} />
      </PageContainer>
    </>
  );
}
