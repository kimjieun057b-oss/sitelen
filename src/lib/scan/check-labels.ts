import type { CheckResult, ScanSeverity, ScanStatus } from "@/lib/scan/types";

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
  "seo.meta-description": "Meta description 누락",
  "seo.canonical": "Canonical URL 누락",
  "seo.structured-data": "구조화 데이터 확인 필요",
  "seo.robots-txt": "robots.txt 접근 불가",
  "seo.sitemap": "sitemap.xml 접근 불가",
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
