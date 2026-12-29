# SEO 검사 테스트 기록

> 목적: `src/lib/scan/checks/seo.ts`가 실제 사이트에서 무엇을 발견하고 무엇을 놓치는지 누적 기록해, 체크 항목의 정확성·일관성을 추적하고 이후 Phase 7(하네스 효과 평가)의 baseline 데이터로도 쓸 수 있게 한다.
> 코드가 "무엇을 바꿨는지"는 git log, 작업 과정 전반의 회고는 [HISTORY.md](HISTORY.md)를 참고. 이 문서는 "같은 검사를 실행했을 때 실제로 어떤 점수·결과가 나왔는지"만 남긴다.

## 기록 방식

- **새 테스트 세션은 파일 맨 위에 추가한다** (최신이 먼저 보이도록).
- 세션 제목은 `## YYYY-MM-DD — 테스트 맥락` 형식 (예: 어떤 변경 직후 검증했는지).
- 세션 안에는 그때 실행한 모든 대상의 요약 표를 먼저 두고, 특이사항이 있으면 표 아래에 짧게 적는다.
- 요약 표 컬럼: **대상 URL / SEO 점수 / 발견 항목 / 작업 ID(UTC 시각)**.
- 같은 대상을 반복 테스트했을 때 점수나 발견 항목이 달라지면 반드시 적는다 — 그 자체가 체크 로직의 일관성에 대한 신호다.

---

## 2026-11-30 — 채점 기준 개편 (플랫 차감 → 카테고리 가중치)

다른 SEO 체크 서비스 3곳에 `https://www.gecode.kr/`을 테스트해보니 37점/94점/93점으로 결과가 크게 갈렸다. 가장 높은 점수(93~94점)를 준 서비스의 공개 채점 기준을 참고해 비교해보니, sitelen의 기존 `scoreFromIssues`(심각도별 플랫 차감: high -25 / medium -12 / low -5, 체크 항목 6개뿐)는 체크 커버리지가 너무 좁아 "실제로 SEO가 완벽해서"가 아니라 "우리가 보는 항목이 적어서" 100점이 나오는 구조였다 (바로 아래 섹션의 2026-11-29 기록 참고).

이를 계기로 `seo.ts`의 체크 항목을 14종 + robots/sitemap 2종으로 확장하고, 채점 방식을 카테고리 가중치 합산(콘텐츠 SEO 50 / 기술적 SEO 30 / 검색엔진 친화도 20 = 100)으로 교체했다. 속도는 의도적으로 제외했다 — 이미 Lighthouse 기반 `performance` 카테고리가 별도로, 더 정확하게 측정하고 있어 중복 계산을 피하기 위함. 상세 배점은 [seo.ts](../src/lib/scan/checks/seo.ts)의 `WEIGHTS` 상수 참고. 툴 버전 `sitelen-seo-checker@0.2.0`부터 적용.

**추가 확장 (같은 날, 0.3.0)**: title/description 길이 적정성, heading 단계 건너뜀 여부, canonical이 실제 접속 URL과 일치하는지, HTML5 doctype, Twitter Card, robots.txt/sitemap.xml 내용 유효성(단순 200 응답이 아니라 `User-agent:` 규칙·`<urlset>/<loc>` 구조 존재까지 확인) 체크를 추가했다. 가중치를 재배분해 여전히 콘텐츠 50 / 기술 30 / 검색엔진 친화도 20 = 100을 유지한다.

**비고**: 이 개편 이후 바로 아래 세션(axe-core 비교, 체크 항목 6개 기준)의 점수는 더 이상 재현되지 않는다 — 예를 들어 `example.com`은 이제 항목이 늘어난 만큼 61점보다 낮게 나올 가능성이 높다. 재검증은 다음 테스트 세션에서 수행한다.

---

## 2026-11-30 — Phase 3 end-to-end 검증 + axe-core 버그 수정 전후 비교

Supabase 저장 연동을 검증하면서 동시에 SEO 체크 결과를 수집했다. 같은 `https://www.gecode.kr/`을 axe-core 버그 수정(`serverExternalPackages` 조정) 전후로 여러 번 반복 실행했는데, **SEO 점수와 발견 항목은 매 실행마다 100% 동일**했다 — 이번에 발견된 축 간 간섭 문제(접근성 검사가 번들링 이슈로 실패)가 SEO 체크 결과 자체에는 영향을 주지 않았다는 뜻.

| 대상 URL | SEO 점수 | 발견 항목 | 작업 ID (UTC 시각) |
|---|---|---|---|
| `https://example.com` | 61 | meta description 누락, canonical 누락, 구조화 데이터 없음, robots.txt 404, sitemap.xml 404 (5건) | `faee6214-…` (2026-11-29T15:18) |
| `https://www.gecode.kr/` | 100 | 없음 | `8a612101-…` (2026-11-29T15:26) |
| `https://www.gecode.kr/` | 100 | 없음 (재실행, axe 버그 수정 전) | `6cbe1434-…` (2026-11-29T15:32) |
| `https://www.gecode.kr/` | 100 | 없음 (재실행, axe 버그 수정 후) | `a7d17971-…` (2026-11-29T15:35) |
| `https://www.gecode.kr/` | 100 | 없음 (재실행) | `1395cdda-…` (2026-11-29T15:36) |
| `https://www.gecode.kr/` | 100 | 없음 (재실행) | `37badf62-…` (2026-11-29T15:36) |

### `https://example.com` 상세 (61점)

| checkId | 심각도 | 근거 | 상태 |
|---|---|---|---|
| `seo.canonical` | medium | `link[rel="canonical"]` 태그를 찾지 못함 | found |
| `seo.meta-description` | medium | `meta[name="description"]` 태그를 찾지 못함 | found |
| `seo.structured-data` | low | JSON-LD 구조화 데이터를 찾지 못함 | found |
| `seo.robots-txt` | low | `robots.txt` 요청이 404 | found |
| `seo.sitemap` | low | `sitemap.xml` 요청이 404 | found |

### `https://www.gecode.kr/` 상세 (100점, 전 회차 동일)

발견된 문제 없음 — title/description/canonical/구조화 데이터/robots.txt/sitemap.xml 체크를 모두 통과.

**비고**:
- `example.com`은 IANA가 문서/예시용으로 운영하는 극단적으로 단순한 페이지라 SEO 메타데이터가 거의 없는 게 당연하다. 61점은 체크 로직이 잘못된 게 아니라 대상 자체의 실제 상태를 정확히 반영한 결과로 보인다.
- 아직 실제 SEO 문제가 있는 "중간 복잡도" 사이트로는 테스트해보지 않았다 — `seo.title`(제목 누락) 체크는 이번 세션에서 한 번도 발생하지 않아 실제로 발견되는지 아직 확인되지 않았다.
