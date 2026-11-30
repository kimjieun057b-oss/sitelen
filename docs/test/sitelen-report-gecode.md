# Sitelen 진단 보고서

- 대상 URL: https://www.gecode.kr
- 작업 ID: 73669903-0f93-4339-a3ab-bed6b270ce5d
- 진단 시작: 2026-11-30T02:17:10.449+00:00
- 진단 완료: 2026-11-30T02:17:30.304+00:00
- 상태: completed

## 카테고리별 점수

| 카테고리 | 점수 | 요약 |
|---|---|---|
| 성능 | 94 | LCP(최대 콘텐츠풀 페인트): 3.0 s |
| 기본 SEO | 93 | 이미지 15개 중 5개에 alt 설명이 없습니다. 외 1건 |
| 접근성 | 88 | Ensure all page content is contained by landmarks (영향받은 요소 3개) |

## 세부 검사 결과

### LCP 개선 필요

- 카테고리: 성능
- 심각도: 중간
- 상태: 발견됨
- 근거: LCP(최대 콘텐츠풀 페인트): 3.0 s
- 권장 조치: 핵심 콘텐츠 이미지를 최적화하고 렌더링 차단 리소스를 줄이세요.
- 검증 방법: Lighthouse (lighthouse@13.6.0)
- 측정 시각: 2026-11-30T02:17:17.09+00:00

### All page content should be contained by …

- 카테고리: 접근성
- 심각도: 중간
- 상태: 발견됨
- 근거: Ensure all page content is contained by landmarks (영향받은 요소 3개)
- 권장 조치: All page content should be contained by landmarks
- 검증 방법: axe-core (axe-core@4.14.1)
- 측정 시각: 2026-11-30T02:17:28.587+00:00

### 이미지 alt 속성 누락

- 카테고리: 기본 SEO
- 심각도: 중간
- 상태: 발견됨
- 근거: 이미지 15개 중 5개에 alt 설명이 없습니다.
- 권장 조치: 모든 <img> 태그에 의미 있는 alt 텍스트를 추가하세요.
- 검증 방법: 렌더링된 DOM 파싱 (sitelen-seo-checker@0.3.0)
- 측정 시각: 2026-11-30T02:17:29.605+00:00

### Canonical URL 불일치

- 카테고리: 기본 SEO
- 심각도: 중간
- 상태: 발견됨
- 근거: canonical(https://gecode.kr)이 현재 접속 URL(https://www.gecode.kr/)과 일치하지 않습니다.
- 권장 조치: canonical URL이 실제 접속 URL과 일치하도록 수정하세요. (트레일링 슬래시·쿼리스트링 확인)
- 검증 방법: 렌더링된 DOM 파싱 (sitelen-seo-checker@0.3.0)
- 측정 시각: 2026-11-30T02:17:29.605+00:00

---

※ AEO/GEO는 관찰 가능한 콘텐츠 구조에 대한 휴리스틱 진단으로 검색 노출이나 AI 인용을 보장하지 않습니다. 보안 관련 항목은 URL 공개 설정에 대한 관찰이며 저장소 코드 취약점 전체를 판정하지 않습니다. 확인 불가 항목은 문제 없음으로 간주하지 않습니다.