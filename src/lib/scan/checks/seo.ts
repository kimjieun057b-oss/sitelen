import type { Page } from "playwright";
import type { CheckResult, ScanSeverity } from "@/lib/scan/types";

const TOOL_VERSION = "sitelen-seo-checker@0.3.0";

// 채점 기준 (콘텐츠 SEO 50 / 기술적 SEO 30 / 검색엔진 친화도 20 = 100).
// 속도는 여기서 다루지 않는다 — Lighthouse 기반 performance 카테고리가 이미 더 정확하게 측정한다.
const WEIGHTS = {
  // 콘텐츠 SEO (50)
  title: 8,
  titleSingle: 3,
  titleLength: 4,
  description: 8,
  descriptionLength: 4,
  h1: 7,
  h1Single: 3,
  headingHierarchy: 5,
  imgAlt: 8,
  // 기술적 SEO (30)
  canonical: 6,
  canonicalMatch: 4,
  indexable: 6,
  viewport: 4,
  lang: 4,
  https: 4,
  doctype: 2,
  // 검색엔진 친화도 (20)
  robotsTxt: 4,
  sitemapXml: 4,
  favicon: 2,
  ogTags: 4,
  twitterCard: 3,
  structuredData: 3,
} as const;

const TITLE_LENGTH_RANGE = [10, 60] as const;
const DESCRIPTION_LENGTH_RANGE = [50, 160] as const;

type DomSeoSnapshot = {
  titleCount: number;
  title: string;
  description: string;
  canonical: string;
  structuredDataCount: number;
  h1Count: number;
  headingSkip: boolean;
  viewportExists: boolean;
  lang: string;
  robotsMetaContent: string;
  faviconExists: boolean;
  doctypeIsHtml5: boolean;
  twitterCardExists: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  imgTotal: number;
  imgMissingAlt: number;
  mixedContentCount: number;
};

type Outcome = { points: number; check: CheckResult | null };

function severityForWeight(weight: number): ScanSeverity {
  if (weight >= 7) return "high";
  if (weight >= 4) return "medium";
  return "low";
}

export async function runSeoChecks(
  page: Page,
  targetUrl: string,
): Promise<{ score: number; checks: CheckResult[] }> {
  const timestamp = new Date().toISOString();

  const dom: DomSeoSnapshot = await page.evaluate(() => {
    const getMeta = (name: string) =>
      document.querySelector(`meta[name="${name}"]`)?.getAttribute("content")?.trim() ?? "";
    const getOg = (property: string) =>
      document.querySelector(`meta[property="${property}"]`)?.getAttribute("content")?.trim() ?? "";

    const images = Array.from(document.querySelectorAll("img"));
    const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];

    const headingLevels = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((h) =>
      Number(h.tagName.slice(1)),
    );
    let maxSeenLevel = 0;
    let headingSkip = false;
    for (const level of headingLevels) {
      if (level > maxSeenLevel + 1) {
        headingSkip = true;
        break;
      }
      if (level > maxSeenLevel) maxSeenLevel = level;
    }

    const doctype = document.doctype;
    const doctypeIsHtml5 = !!doctype && doctype.name.toLowerCase() === "html" && !doctype.publicId && !doctype.systemId;

    return {
      titleCount: document.querySelectorAll("title").length,
      title: document.title?.trim() ?? "",
      description: getMeta("description"),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
      structuredDataCount: document.querySelectorAll('script[type="application/ld+json"]').length,
      h1Count: document.querySelectorAll("h1").length,
      headingSkip,
      viewportExists: !!document.querySelector('meta[name="viewport"]'),
      lang: document.documentElement.getAttribute("lang")?.trim() ?? "",
      robotsMetaContent: getMeta("robots"),
      faviconExists: !!document.querySelector('link[rel~="icon"]'),
      doctypeIsHtml5,
      twitterCardExists: !!document.querySelector('meta[name="twitter:card"]'),
      ogTitle: getOg("og:title"),
      ogDescription: getOg("og:description"),
      ogImage: getOg("og:image"),
      ogUrl: getOg("og:url"),
      imgTotal: images.length,
      imgMissingAlt: images.filter((img) => !(img.getAttribute("alt") ?? "").trim()).length,
      mixedContentCount:
        location.protocol === "https:"
          ? resources.filter((r) => r.name.startsWith("http://")).length
          : 0,
    };
  });

  const [robotsOutcome, sitemapOutcome] = await Promise.all([
    checkRobotsTxt(targetUrl, timestamp),
    checkSitemapXml(targetUrl, timestamp),
  ]);

  const outcomes: Outcome[] = [
    checkTitleExists(dom, timestamp),
    checkTitleSingle(dom, timestamp),
    checkTitleLength(dom, timestamp),
    checkDescription(dom, timestamp),
    checkDescriptionLength(dom, timestamp),
    checkH1Exists(dom, timestamp),
    checkH1Single(dom, timestamp),
    checkHeadingHierarchy(dom, timestamp),
    checkImgAlt(dom, timestamp),
    checkCanonical(dom, timestamp),
    checkCanonicalMatch(dom, targetUrl, timestamp),
    checkIndexable(dom, timestamp),
    checkViewport(dom, timestamp),
    checkLang(dom, timestamp),
    checkHttps(targetUrl, dom, timestamp),
    checkDoctype(dom, timestamp),
    checkFavicon(dom, timestamp),
    checkOgTags(dom, timestamp),
    checkTwitterCard(dom, timestamp),
    checkStructuredData(dom, timestamp),
    robotsOutcome,
    sitemapOutcome,
  ];

  const rawScore = outcomes.reduce((sum, o) => sum + o.points, 0);
  const checks = outcomes.map((o) => o.check).filter((c): c is CheckResult => c !== null);

  return { score: Math.max(0, Math.min(100, Math.round(rawScore))), checks };
}

function checkTitleExists(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.title;
  if (dom.title) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.title",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: "페이지에 <title> 태그가 없거나 비어 있습니다.",
      recommendation: "페이지 내용을 요약하는 고유한 <title>을 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkTitleSingle(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.titleSingle;
  if (dom.titleCount === 0) return { points: 0, check: null };
  if (dom.titleCount === 1) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.title-single",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: `<title> 태그가 ${dom.titleCount}개 발견되었습니다.`,
      recommendation: "페이지당 <title> 태그는 1개만 사용하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkTitleLength(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.titleLength;
  if (!dom.title) return { points: 0, check: null };

  const length = dom.title.length;
  const [min, max] = TITLE_LENGTH_RANGE;
  if (length >= min && length <= max) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.title-length",
      category: "seo",
      severity: "low",
      evidence: `Title 길이가 ${length}자입니다. (권장: ${min}~${max}자)`,
      recommendation: `제목을 ${min}~${max}자 내외로 조정해 검색 결과에서 잘리지 않게 하세요.`,
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkDescription(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.description;
  if (dom.description) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.meta-description",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: 'meta[name="description"] 태그를 찾지 못했습니다.',
      recommendation: "150~160자 내외의 고유한 meta description을 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkDescriptionLength(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.descriptionLength;
  if (!dom.description) return { points: 0, check: null };

  const length = dom.description.length;
  const [min, max] = DESCRIPTION_LENGTH_RANGE;
  if (length >= min && length <= max) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.description-length",
      category: "seo",
      severity: "low",
      evidence: `Meta description 길이가 ${length}자입니다. (권장: ${min}~${max}자)`,
      recommendation: `설명을 ${min}~${max}자 내외로 조정해 검색 결과 스니펫이 잘리지 않게 하세요.`,
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkH1Exists(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.h1;
  if (dom.h1Count >= 1) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.h1",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: "H1 태그를 찾지 못했습니다.",
      recommendation: "페이지의 핵심 주제를 나타내는 H1 태그를 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkH1Single(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.h1Single;
  if (dom.h1Count === 0) return { points: 0, check: null };
  if (dom.h1Count === 1) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.h1-single",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: `H1 태그가 ${dom.h1Count}개 발견되었습니다.`,
      recommendation: "H1 태그는 페이지당 1개만 사용하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkHeadingHierarchy(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.headingHierarchy;
  if (!dom.headingSkip) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.heading-hierarchy",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: "제목 태그(H1~H6) 단계를 건너뛴 부분이 있습니다. (예: H1 다음 바로 H3)",
      recommendation: "제목 태그는 단계를 건너뛰지 말고 순서대로(H1→H2→H3) 사용하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkImgAlt(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.imgAlt;
  if (dom.imgTotal === 0 || dom.imgMissingAlt === 0) return { points: weight, check: null };

  const ratioOk = (dom.imgTotal - dom.imgMissingAlt) / dom.imgTotal;
  return {
    points: weight * ratioOk,
    check: {
      checkId: "seo.img-alt",
      category: "seo",
      severity: ratioOk < 0.5 ? "high" : ratioOk < 0.9 ? "medium" : "low",
      evidence: `이미지 ${dom.imgTotal}개 중 ${dom.imgMissingAlt}개에 alt 설명이 없습니다.`,
      recommendation: "모든 <img> 태그에 의미 있는 alt 텍스트를 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkCanonical(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.canonical;
  if (dom.canonical) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.canonical",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: 'link[rel="canonical"] 태그를 찾지 못했습니다.',
      recommendation: "중복 콘텐츠 방지를 위해 canonical URL을 지정하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function normalizeUrlForCompare(raw: string, base: string): string | null {
  try {
    const url = new URL(raw, base);
    const pathname = url.pathname !== "/" && url.pathname.endsWith("/") ? url.pathname.slice(0, -1) : url.pathname;
    return `${url.protocol}//${url.host.toLowerCase()}${pathname}`;
  } catch {
    return null;
  }
}

function checkCanonicalMatch(dom: DomSeoSnapshot, targetUrl: string, timestamp: string): Outcome {
  const weight = WEIGHTS.canonicalMatch;
  if (!dom.canonical) return { points: 0, check: null };

  const canonicalNorm = normalizeUrlForCompare(dom.canonical, targetUrl);
  const targetNorm = normalizeUrlForCompare(targetUrl, targetUrl);
  if (canonicalNorm && targetNorm && canonicalNorm === targetNorm) return { points: weight, check: null };

  return {
    points: 0,
    check: {
      checkId: "seo.canonical-match",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: `canonical(${dom.canonical})이 현재 접속 URL(${targetUrl})과 일치하지 않습니다.`,
      recommendation: "canonical URL이 실제 접속 URL과 일치하도록 수정하세요. (트레일링 슬래시·쿼리스트링 확인)",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkIndexable(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.indexable;
  if (!dom.robotsMetaContent.toLowerCase().includes("noindex")) {
    return { points: weight, check: null };
  }
  return {
    points: 0,
    check: {
      checkId: "seo.indexable",
      category: "seo",
      severity: "high",
      evidence: `meta robots에 noindex가 설정되어 있습니다. (${dom.robotsMetaContent})`,
      recommendation: "검색엔진에 노출되어야 하는 페이지라면 noindex를 제거하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkViewport(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.viewport;
  if (dom.viewportExists) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.viewport",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: 'meta[name="viewport"] 태그를 찾지 못했습니다.',
      recommendation: "반응형 레이아웃을 위해 viewport 메타 태그를 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkLang(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.lang;
  if (dom.lang) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.lang",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: "<html> 태그에 lang 속성이 없습니다.",
      recommendation: '<html lang="ko">처럼 문서 언어를 명시하세요.',
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkHttps(targetUrl: string, dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.https;
  const protocol = new URL(targetUrl).protocol;

  if (protocol !== "https:") {
    return {
      points: 0,
      check: {
        checkId: "seo.https",
        category: "seo",
        severity: "high",
        evidence: "사이트가 HTTPS로 제공되지 않습니다.",
        recommendation: "SSL 인증서를 적용해 전체 사이트를 HTTPS로 전환하세요.",
        status: "found",
        verificationMethod: "URL 프로토콜 확인",
        toolVersion: TOOL_VERSION,
        timestamp,
      },
    };
  }

  if (dom.mixedContentCount > 0) {
    return {
      points: weight * 0.4,
      check: {
        checkId: "seo.mixed-content",
        category: "seo",
        severity: "medium",
        evidence: `HTTPS 페이지에서 HTTP로 로드되는 리소스가 ${dom.mixedContentCount}개 있습니다.`,
        recommendation: "모든 하위 리소스를 HTTPS 경로로 전환하세요.",
        status: "found",
        verificationMethod: "렌더링된 리소스 타이밍 분석",
        toolVersion: TOOL_VERSION,
        timestamp,
      },
    };
  }

  return { points: weight, check: null };
}

function checkDoctype(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.doctype;
  if (dom.doctypeIsHtml5) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.doctype",
      category: "seo",
      severity: "low",
      evidence: "HTML5 DOCTYPE(<!DOCTYPE html>) 선언을 찾지 못했습니다.",
      recommendation: "문서 최상단에 <!DOCTYPE html>을 선언하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkFavicon(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.favicon;
  if (dom.faviconExists) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.favicon",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: '파비콘(link[rel="icon"])을 찾지 못했습니다.',
      recommendation: "브랜드 인지도와 즐겨찾기 표시를 위해 파비콘을 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkOgTags(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.ogTags;
  const tags = [dom.ogTitle, dom.ogDescription, dom.ogImage, dom.ogUrl];
  const presentCount = tags.filter(Boolean).length;

  if (presentCount === tags.length) return { points: weight, check: null };
  return {
    points: weight * (presentCount / tags.length),
    check: {
      checkId: "seo.og-tags",
      category: "seo",
      severity: presentCount === 0 ? "medium" : "low",
      evidence: `Open Graph 태그 ${tags.length}개 중 ${presentCount}개만 작성되어 있습니다.`,
      recommendation: "og:title, og:description, og:image, og:url을 모두 채워 소셜 공유 미리보기를 보장하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkTwitterCard(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.twitterCard;
  if (dom.twitterCardExists) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.twitter-card",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: 'meta[name="twitter:card"] 태그를 찾지 못했습니다.',
      recommendation: "트위터(X) 공유 미리보기를 위해 twitter:card 메타 태그를 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function checkStructuredData(dom: DomSeoSnapshot, timestamp: string): Outcome {
  const weight = WEIGHTS.structuredData;
  if (dom.structuredDataCount > 0) return { points: weight, check: null };
  return {
    points: 0,
    check: {
      checkId: "seo.structured-data",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: "JSON-LD 구조화 데이터를 찾지 못했습니다.",
      recommendation: "검색 결과 리치 스니펫을 위해 schema.org 구조화 데이터 추가를 고려하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

function unreachableFileCheck(checkId: string, fileName: string, url: string, weight: number, timestamp: string): CheckResult {
  return {
    checkId,
    category: "seo",
    severity: severityForWeight(weight),
    evidence: `${fileName} 요청이 실패했습니다. (${url})`,
    recommendation: `크롤러 접근성을 위해 ${fileName}을 공개 경로에 제공하세요.`,
    status: "unverifiable",
    verificationMethod: "HTTP 요청",
    toolVersion: TOOL_VERSION,
    timestamp,
  };
}

function badStatusFileCheck(
  checkId: string,
  fileName: string,
  url: string,
  status: number,
  weight: number,
  timestamp: string,
): CheckResult {
  return {
    checkId,
    category: "seo",
    severity: severityForWeight(weight),
    evidence: `${fileName} 요청이 ${status} 상태를 반환했습니다. (${url})`,
    recommendation: `크롤러 접근성을 위해 ${fileName}을 공개 경로에 제공하세요.`,
    status: "found",
    verificationMethod: "HTTP 요청",
    toolVersion: TOOL_VERSION,
    timestamp,
  };
}

async function checkRobotsTxt(targetUrl: string, timestamp: string): Promise<Outcome> {
  const weight = WEIGHTS.robotsTxt;
  const url = new URL("/robots.txt", targetUrl).toString();

  let response: Response;
  try {
    response = await fetch(url, { method: "GET", signal: AbortSignal.timeout(8_000) });
  } catch {
    return { points: 0, check: unreachableFileCheck("seo.robots-txt", "robots.txt", url, weight, timestamp) };
  }
  if (!response.ok) {
    return {
      points: 0,
      check: badStatusFileCheck("seo.robots-txt", "robots.txt", url, response.status, weight, timestamp),
    };
  }

  const text = await response.text();
  if (/user-agent\s*:/i.test(text)) return { points: weight, check: null };

  return {
    points: 0,
    check: {
      checkId: "seo.robots-txt",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: `robots.txt는 접근 가능하지만 User-agent 규칙을 찾지 못했습니다. (${url})`,
      recommendation: "robots.txt에 User-agent 및 크롤링 규칙을 명시하세요.",
      status: "found",
      verificationMethod: "HTTP 요청 + 내용 검증",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}

async function checkSitemapXml(targetUrl: string, timestamp: string): Promise<Outcome> {
  const weight = WEIGHTS.sitemapXml;
  const url = new URL("/sitemap.xml", targetUrl).toString();

  let response: Response;
  try {
    response = await fetch(url, { method: "GET", signal: AbortSignal.timeout(8_000) });
  } catch {
    return { points: 0, check: unreachableFileCheck("seo.sitemap", "sitemap.xml", url, weight, timestamp) };
  }
  if (!response.ok) {
    return {
      points: 0,
      check: badStatusFileCheck("seo.sitemap", "sitemap.xml", url, response.status, weight, timestamp),
    };
  }

  const text = await response.text();
  if (/<urlset|<sitemapindex/i.test(text) && /<loc>/i.test(text)) return { points: weight, check: null };

  return {
    points: 0,
    check: {
      checkId: "seo.sitemap",
      category: "seo",
      severity: severityForWeight(weight),
      evidence: `sitemap.xml은 접근 가능하지만 유효한 <urlset>/<loc> 구조를 찾지 못했습니다. (${url})`,
      recommendation: "sitemap.xml이 올바른 XML 사이트맵 스키마(<urlset><url><loc>...)를 따르는지 확인하세요.",
      status: "found",
      verificationMethod: "HTTP 요청 + 내용 검증",
      toolVersion: TOOL_VERSION,
      timestamp,
    },
  };
}
