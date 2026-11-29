import type { CategoryResult, CheckResult, ScanJob, ScanStep } from "@/lib/scan/types";

const jobs = new Map<string, ScanJob>();

export function createJob(jobId: string, targetUrl: string, steps: ScanStep[]): ScanJob {
  const job: ScanJob = {
    jobId,
    targetUrl,
    status: "queued",
    steps,
    categoryResults: [],
    checkResults: [],
    error: null,
    createdAt: new Date().toISOString(),
    finishedAt: null,
  };
  jobs.set(jobId, job);
  return job;
}

export function getJob(jobId: string): ScanJob | undefined {
  return jobs.get(jobId);
}

export function updateJob(jobId: string, patch: Partial<ScanJob>): ScanJob | undefined {
  const job = jobs.get(jobId);
  if (!job) return undefined;
  const next = { ...job, ...patch };
  jobs.set(jobId, next);
  return next;
}

export function updateStep(jobId: string, stepId: string, state: ScanStep["state"]): void {
  const job = jobs.get(jobId);
  if (!job) return;
  const steps = job.steps.map((step) => (step.id === stepId ? { ...step, state } : step));
  jobs.set(jobId, { ...job, steps });
}

const SAMPLE_TARGET_URL = "https://example.com";

const sampleCategoryResults: CategoryResult[] = [
  { category: "performance", label: "성능", score: 78, summary: "LCP 개선이 필요합니다." },
  { category: "seo", label: "기본 SEO", score: 85, summary: "일부 페이지에 meta description이 없습니다." },
  { category: "accessibility", label: "접근성", score: 90, summary: "이미지 대체 텍스트가 일부 누락되었습니다." },
  { category: "security", label: "보안", score: 70, summary: "일부 보안 헤더가 설정되지 않았습니다." },
  { category: "aeo", label: "AEO/GEO", score: 65, summary: "콘텐츠 구조화가 제한적입니다." },
];

const sampleCheckResults: CheckResult[] = [
  {
    checkId: "seo.meta-description",
    category: "seo",
    severity: "medium",
    evidence: "3개 페이지에서 meta description 태그를 찾지 못했습니다.",
    recommendation: "각 페이지에 고유한 meta description을 추가하세요.",
    status: "found",
    verificationMethod: "정적 HTML 파싱",
    toolVersion: "sitelen-seo-checker@0.1.0",
    timestamp: "2026-11-09T01:00:30Z",
  },
  {
    checkId: "a11y.image-alt",
    category: "accessibility",
    severity: "high",
    evidence: "이미지 12개 중 4개에 alt 속성이 없습니다.",
    recommendation: "모든 이미지에 의미 있는 대체 텍스트를 추가하세요.",
    status: "unresolved",
    verificationMethod: "axe-core",
    toolVersion: "axe-core@4.14.1",
    timestamp: "2026-11-09T01:00:30Z",
  },
  {
    checkId: "security.headers",
    category: "security",
    severity: "medium",
    evidence: "Content-Security-Policy 헤더가 응답에 없습니다.",
    recommendation: "서버 설정에서 CSP 헤더를 추가하세요.",
    status: "unverifiable",
    verificationMethod: "HTTP 헤더 검사",
    toolVersion: "sitelen-security-checker@0.1.0",
    timestamp: "2026-11-09T01:00:30Z",
  },
  {
    checkId: "perf.image-compression",
    category: "performance",
    severity: "low",
    evidence: "하네스 적용 후 재검증 결과 LCP가 3.2초에서 1.8초로 개선되었습니다.",
    recommendation: "압축된 이미지가 다음 배포에서도 유지되는지 재확인하세요.",
    status: "improved",
    verificationMethod: "Lighthouse 재실행",
    toolVersion: "lighthouse@13.6.0",
    timestamp: "2026-11-09T01:00:30Z",
  },
];

jobs.set("sample", {
  jobId: "sample",
  targetUrl: SAMPLE_TARGET_URL,
  status: "completed",
  steps: createSeededSteps(),
  categoryResults: sampleCategoryResults,
  checkResults: sampleCheckResults,
  error: null,
  createdAt: "2026-11-09T01:00:00Z",
  finishedAt: "2026-11-09T01:00:30Z",
});

function createSeededSteps(): ScanStep[] {
  return [
    { id: "validate-url", label: "URL 검증", state: "done" },
    { id: "performance", label: "성능 검사 (Lighthouse)", state: "done" },
    { id: "accessibility", label: "접근성 검사 (axe-core)", state: "done" },
    { id: "seo", label: "기본 SEO 검사", state: "done" },
    { id: "normalize", label: "결과 정규화", state: "done" },
  ];
}
