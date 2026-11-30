import Link from "next/link";
import { Check, Sparkle } from "lucide-react";
import SectionHeading from "@/components/common/SectionHeading";
import PageContainer from "@/components/layout/PageContainer";
import ScanUrlForm from "@/components/domain/ScanUrlForm";
import CategoryFeatureGrid, { type CategoryFeature } from "@/components/domain/CategoryFeatureGrid";
import FeatureScopeSection from "@/components/domain/FeatureScopeSection";
import type { FeatureScope } from "@/components/domain/FeatureScopeCard";

const categoryFeatures: CategoryFeature[] = [
  {
    category: "performance",
    name: "Performance",
    description: "Lighthouse 지표와 이미지·리소스 개선 후보를 확인합니다.",
  },
  {
    category: "seo",
    name: "SEO",
    description: "메타 정보, canonical, robots, sitemap, 구조화 데이터를 점검합니다.",
  },
  {
    category: "accessibility",
    name: "Accessibility",
    description: "axe-core 기반 접근성 문제와 대체 텍스트, 폼 레이블을 확인합니다.",
  },
  {
    category: "security",
    name: "Security",
    description: "HTTPS, 보안 헤더, 공개 설정 및 쿠키 관련 항목을 관찰합니다.",
  },
  {
    category: "aeo",
    name: "AEO / GEO",
    description: "콘텐츠 구조, 답변 명확성, 출처 단서와 크롤러 접근성을 살펴봅니다.",
  },
];

const howItWorks = [
  {
    num: "01 / DIAGNOSE",
    title: "웹사이트 진단",
    description: "공개 URL을 입력하면 검사 도구가 웹사이트를 확인하고 관찰 근거를 수집합니다.",
  },
  {
    num: "02 / IMPROVE",
    title: "개선 방향 확인",
    description: "문제의 우선순위와 권장 조치를 확인하고, 향후 AI 기반 코드 개선으로 확장합니다.",
  },
  {
    num: "03 / VERIFY",
    title: "변경 사항 검증",
    description: "테스트와 재진단으로 실제 개선 여부를 확인하고 변경 전후를 비교합니다.",
  },
];

const featureScopes: FeatureScope[] = [
  {
    id: "free",
    eyebrow: "지금 제공",
    name: "무료 검사 범위",
    statPrefix: "제공 범위",
    stat: "5개 영역 진단",
    description:
      "URL 하나로 성능, SEO, 접근성, 보안, AEO를 로그인 없이 진단합니다.",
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
    description:
      "AI가 진단 결과를 해석하고 우선순위를 설명하되, 원본 증거는 항상 함께 남깁니다.",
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
    description:
      "최소 권한으로 저장소를 연결하고, 별도 브랜치에서 변경한 뒤 diff와 테스트 결과를 검토합니다.",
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
        <PageContainer>
          <div className="mx-auto flex max-w-[860px] flex-col items-center gap-0 py-16 text-center sm:py-24">
            <span className="eyebrow-pill">
              <Sparkle className="size-3.5" aria-hidden="true" />
              WEBSITE INTELLIGENCE PLATFORM
            </span>
            <h1
              id="hero-heading"
              className="mt-5 text-[42px] leading-[1.08] font-extrabold tracking-[-0.055em] text-foreground sm:text-[58px] lg:text-[68px]"
            >
              Evidence,
              <br />
              <span className="text-hero-gradient">Not Guesswork.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-[620px] text-base leading-[1.8] text-muted-foreground sm:text-[16px]">
              URL 하나로 성능, SEO, 접근성, 보안, AEO를 진단합니다. AI가 제안한 코드 수정은 적용 전에
              테스트로 다시 검증합니다.
            </p>
            <div className="mt-8 w-full max-w-[760px]">
              <ScanUrlForm />
            </div>
            <p className="mt-3 text-base text-muted-foreground">
              계정 없이 바로 시작 · <span className="text-foreground/80">개인 API 키 불필요</span> · 공개
              웹사이트 대상
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-base text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Check className="size-3.5 text-success" aria-hidden="true" />
                근거 기반 진단
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-3.5 text-success" aria-hidden="true" />
                결과 Markdown 다운로드
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-3.5 text-success" aria-hidden="true" />
                검증 불가 항목 별도 표시
              </span>
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer>
        <section
          id="checks"
          aria-labelledby="checks-heading"
          className="flex flex-col gap-6 border-t border-border py-14 sm:py-16"
        >
          <SectionHeading
            id="checks-heading"
            kicker="WHAT WE CHECK"
            title="웹사이트의 핵심 품질을 한눈에"
            description="다섯 가지 영역을 동일한 기준으로 검사하고 결과를 정리합니다."
          />
          <CategoryFeatureGrid items={categoryFeatures} />
        </section>

        <section aria-labelledby="how-heading" className="flex flex-col gap-6 pb-16 sm:pb-20">
          <SectionHeading
            id="how-heading"
            kicker="HOW IT WORKS"
            title="진단에서 검증까지, 명확한 과정"
            description="결과를 보여주는 데서 끝나지 않고 개선 여부를 확인할 수 있도록 설계합니다."
          />
          <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {howItWorks.map((step) => (
              <li key={step.num}>
                <article className="how-card flex h-full flex-col gap-1.5 p-[22px]">
                  <span className="font-mono text-base text-[color:color-mix(in_oklch,var(--tone-blue)_55%,var(--tone-text-muted))]">
                    {step.num}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="text-base text-muted-foreground">{step.description}</p>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </PageContainer>

      <PageContainer>
        <div id="scope">
          <FeatureScopeSection scopes={featureScopes} />
        </div>
      </PageContainer>

      <PageContainer>
        <div className="border-t border-border py-6 text-center">
          <Link href="/scan/sample" className="text-base text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            샘플 진단 리포트 보기
          </Link>
        </div>
      </PageContainer>
    </>
  );
}
