import type { CheckResult, ScanSeverity, ScanStatus } from "@/lib/scan/types";

export const SCAN_DISCLAIMER =
  "AEO/GEO는 관찰 가능한 콘텐츠 구조에 대한 휴리스틱 진단으로 검색 노출이나 AI 인용을 보장하지 않습니다. " +
  "보안 관련 항목은 URL 공개 설정에 대한 관찰이며 저장소 코드 취약점 전체를 판정하지 않습니다. " +
  "확인 불가 항목은 문제 없음으로 간주하지 않습니다.";

export const SEVERITY_BADGE_LABEL: Record<ScanSeverity, string> = {
  high: "CRITICAL",
  medium: "WARNING",
  low: "INFO",
};

export const SEVERITY_FILTER_LABEL: Record<ScanSeverity, string> = {
  high: "심각",
  medium: "주의",
  low: "정보",
};

export const STATE_LABEL: Record<ScanStatus, string> = {
  found: "발견됨",
  improved: "개선됨",
  unresolved: "미해결",
  unverifiable: "검증 불가",
};

const KNOWN_CHECK_TITLE: Record<string, string> = {
  "seo.title": "페이지 제목 누락",
  "seo.title-single": "Title 태그 중복",
  "seo.title-length": "Title 길이 부적절",
  "seo.meta-description": "Meta description 누락",
  "seo.description-length": "Meta description 길이 부적절",
  "seo.h1": "H1 태그 누락",
  "seo.h1-single": "H1 태그 중복",
  "seo.heading-hierarchy": "제목 태그 단계 건너뜀",
  "seo.img-alt": "이미지 alt 속성 누락",
  "seo.canonical": "Canonical URL 누락",
  "seo.canonical-match": "Canonical URL 불일치",
  "seo.indexable": "noindex로 색인 차단됨",
  "seo.viewport": "Viewport 메타 태그 누락",
  "seo.lang": "HTML lang 속성 누락",
  "seo.https": "HTTPS 미적용",
  "seo.mixed-content": "혼합 콘텐츠(Mixed Content) 발견",
  "seo.doctype": "HTML5 DOCTYPE 누락",
  "seo.favicon": "파비콘 누락",
  "seo.og-tags": "Open Graph 태그 불완전",
  "seo.twitter-card": "Twitter Card 태그 누락",
  "seo.structured-data": "구조화 데이터 확인 필요",
  "seo.robots-txt": "robots.txt 접근 불가 또는 내용 미흡",
  "seo.sitemap": "sitemap.xml 접근 불가 또는 내용 미흡",
  "perf.lcp": "LCP 개선 필요",
  "perf.tbt": "TBT 개선 필요",
  "perf.cls": "CLS 개선 필요",
  "perf.lighthouse": "성능 측정 실패",
  "a11y.axe-core": "접근성 검사 실패",
};

/** A short, headline-style label for a check, falling back to its recommendation text. */
export function getCheckTitle(check: CheckResult): string {
  const known = KNOWN_CHECK_TITLE[check.checkId];
  if (known) return known;
  return check.recommendation.length > 40
    ? `${check.recommendation.slice(0, 40)}…`
    : check.recommendation;
}

const SEVERITY_RANK: Record<ScanSeverity, number> = { high: 0, medium: 1, low: 2 };

export function sortBySeverity(checks: CheckResult[]): CheckResult[] {
  return [...checks].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}
