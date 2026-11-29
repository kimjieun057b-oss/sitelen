# SITELEN 프로젝트 회고록

## 기록 방식

- **새 항목은 파일 맨 위에 추가한다** (최신이 먼저 보이도록).
- 항목 제목은 `## YYYY-MM-DD — 한 줄 요약` 형식.
- 내용은 아래 네 가지를 가능한 포함한다. 전부 채울 필요는 없고, 그 작업에서 실제로 의미 있었던 항목만 쓴다.
  - **현황**: 그 시점에 무엇이 동작했고 무엇이 안 됐는지
  - **발견한 문제**: 겪은 오류·막힌 지점 (재현 조건 포함)
  - **해결**: 어떻게 고쳤는지, 왜 그 방법을 택했는지
  - **회고**: 다음에 비슷한 일을 할 때 참고할 교훈
- 개별 파일/함수 변경 내역은 git 커밋/`git log`가 더 정확하다 — 여기엔 "무슨 코드를 바꿨는지"가 아니라 "무슨 일이 있었는지"를 남긴다.

---

## 2026-11-30 — Phase 4: AI 해석 provider adapter (Cloudflare Workers AI) 구현

**현황**: 원래 PRD는 Vercel + Supabase 중심이었는데, Phase 4를 시작하면서 "전체를 Cloudflare로 옮기면 어떨까"라는 아이디어가 나왔다. 검토해보니 Playwright/Lighthouse/chrome-launcher(axe-core 버그 수정 때 Turbopack 문제로 이미 한 번 고생한 그 조합)는 Cloudflare Workers의 V8 isolate 런타임과 근본적으로 안 맞아서, 전체 이전은 Browser Rendering 기반으로 진단 파이프라인을 다시 짜야 하는 큰 작업이 된다. 대신 **Workers AI만 REST API로 가져와 Phase 4의 AI 제공자로 쓰고, 배포(Vercel)·DB(Supabase)는 그대로 둔다**로 범위를 좁혔다.

**해결**: `src/lib/ai`에 `AiProvider` 인터페이스(제공자를 교체 가능하게)와 Cloudflare Workers AI 구현체를 만들고, `POST /api/scans/:jobId/explain`을 사용자가 명시적으로 눌렀을 때만 호출하도록 했다(스캔 완료 시 자동 생성 안 함 — 비용·레이턴시 둘 다 아끼는 선택). AI 해설은 `scan_jobs.ai_explanation_json`이라는 완전히 분리된 컬럼에 저장해 원본 검사 근거(`scan_results`)와 절대 섞이지 않게 했다.

구현 과정에서 `createJob`/`getJob`이 이제 항상 `ai_explanation_json` 컬럼을 참조하도록 코드를 먼저 바꿔놓고, 실제 Supabase 테이블에는 그 컬럼이 아직 없어서 `POST /api/scans`가 전부 500으로 깨지는 순간이 있었다. Phase 3 때처럼 "마이그레이션 SQL은 코드 리뷰로, 실제 DB 반영은 사용자가 SQL Editor에서" 순서를 그대로 밟아 해결.

**회고**:
- "플랫폼을 통째로 옮길까"라는 질문이 나왔을 때, 바로 찬반을 매기지 않고 각 구성요소(배포/DB/AI)를 분리해서 "어디가 실제로 안 맞는지"를 먼저 짚은 게 좋은 판단이었다 — 결과적으로 전체 이전의 리스크(진단 파이프라인 재작성)와 부분 도입의 이득(무료 AI, 변경 범위 최소화)을 분리해서 비교할 수 있었다.
- DDL(컬럼 추가)은 `supabase-js`의 REST API로 실행할 수 없다 — Phase 3/4 모두 "코드와 마이그레이션 파일은 미리 준비, 실제 반영은 사용자가 SQL Editor에서"라는 같은 패턴을 썼다. 이 프로젝트에서 반복되는 제약이니 기본값으로 가정하고 작업 순서를 짜는 게 낫다.
- Cloudflare Workers AI 같은 작고 빠른 instruct 모델에게 무리하게 구조화된 JSON 응답을 강제하지 않고, 설명 전문을 그대로 저장하는 쪽으로 단순화한 게 맞았다 — "원본 근거와 분리"라는 요구사항은 저장 위치(컬럼)로 이미 충족되고, 텍스트 파싱까지 할 필요는 없었다.

---

## 2026-11-30 — axe-core 접근성 검사가 Turbopack 번들링 때문에 계속 실패하던 문제 해결

**현황**: Phase 3(Supabase 저장 + Markdown 보고서) 완료 후 end-to-end로 실제 사이트를 스캔해보니, 성능·SEO는 정상인데 접근성(axe-core) 검사가 거의 항상 `unverifiable`로 떨어졌다. `example.com`뿐 아니라 실존하는 `https://www.gecode.kr/`로도 재현됐다.

**발견한 문제**:
- axe-core를 단독 Node 스크립트(`node script.mjs`)로 직접 호출하면 두 사이트 모두 매번 성공. 하지만 실제 `next dev` 서버(API 라우트)를 통해 같은 로직을 실행하면 실패 — 코드 로직이 아니라 "어떻게 실행되는가"가 문제라는 신호.
- 처음엔 에러를 `catch {}`로 조용히 삼키고 있어서 원인을 전혀 알 수 없었다. 로깅을 추가하자 처음엔 `TypeError: File URL path must be absolute`(Node 소스맵 처리기 에러)가 보여 "프로젝트 경로에 한글·공백이 있어서 그런가" 하고 잘못된 방향으로 한동안 추적했다.
- 로그 출력 방식을 바꿔 진짜 원인을 확인: 브라우저 페이지 안에서 axe-core 스크립트를 실행할 때 `ReferenceError: module is not defined`가 발생하고 있었다. 소스맵 에러는 이 에러의 스택을 Node가 예쁘게 출력하려다 실패한 부수 현상이었을 뿐, 진짜 원인이 아니었다.
- `next.config.ts`를 보니 `lighthouse`/`chrome-launcher`는 이미 "Turbopack이 파일을 직접 읽어 실행하는 패키지를 제대로 번들링하지 못한다"는 이유로 `serverExternalPackages`에서 제외돼 있었다. `@axe-core/playwright`는 똑같이 axe-core 소스를 디스크에서 읽어 브라우저에 그대로 주입하는 방식인데 이 목록에서 빠져 있었다.

**해결**:
- `@axe-core/playwright`, `axe-core`를 `serverExternalPackages`에 추가해 Turbopack 번들링을 건너뛰고 실제 Node `require`로 로드하게 했다. 이후 세 번 연속 재테스트에서 axe-core가 실제 접근성 위반(예: landmark 관련 규칙)을 정상적으로 찾아냈다.
- 추가로 `runJob.ts`에서 성능·접근성·SEO 각 검사를 개별 try/catch로 감쌌다. 번들링 문제든 다른 원인이든 한 도구가 예기치 않게 죽어도 나머지 카테고리 검사가 통째로 스킵되지 않고, 해당 카테고리만 "검증 불가"로 표시되도록 — PRD의 "확인 불가 ≠ 문제 없음" 원칙을 코드로 강제했다.

**회고**:
- 에러를 `catch {}`로 삼키면 디버깅 시간이 몇 배로 늘어난다. 실패를 허용(graceful degradation)하는 코드라도 최소한 서버 로그에는 원인을 남겨야 한다.
- "단독 스크립트로는 되는데 번들러/프레임워크 안에서는 안 된다"는 증상은 로직 버그가 아니라 번들링/모듈 해석 문제일 가능성이 높다는 신호로 먼저 의심해야 한다. 이미 같은 이유로 예외 처리된 이웃 패키지(`lighthouse`, `chrome-launcher`)가 있었다면 더 빨리 그 패턴을 적용했을 것.
- 첫 번째로 보인 에러 메시지(소스맵 에러)를 그대로 원인으로 단정하지 말 것. 스택 트레이스 출력 과정 자체가 실패할 수 있고, 그 실패 메시지가 진짜 원인을 가릴 수 있다.

---

## 2026-11-30 — Phase 3: Supabase 저장 + Markdown 보고서 다운로드 구현

**현황**: Phase 2까지는 진단 결과가 서버 메모리의 `Map`에만 있어 재시작하면 사라졌고, 보고서 다운로드 버튼은 `reportUrl="#"` 고정값만 받는 정적 UI였다. 이번 작업으로 실제 저장과 다운로드를 연결했다.

**발견한 문제**:
- 기존 UI(`ScanJobView.tsx`)의 보고서 다운로드 링크 2곳이 이미 `/api/scan/${jobId}/report`(단수 `scan`)로 하드코딩돼 있었는데, 실제 API 라우트는 모두 `/api/scans/...`(복수)였다. 전부터 있던 죽은 링크였던 셈.
- `.env.example`을 만들어뒀는데 `.gitignore`의 `.env*` 규칙에 걸려 git에 전혀 커밋되지 않고 있었다 — 비밀값이 없는 템플릿 파일인데도 무시 대상이 된 것.
- `scan_jobs`의 `categoryResults`를 체크 결과만으로 재계산하려 했으나, 성능 점수는 Lighthouse가 매긴 원점수라 이슈 목록만으로는 완벽히 복원할 수 없다는 걸 설계 중에 발견.

**해결**:
- Supabase 서비스 role 클라이언트를 서버 라우트에서만 쓰도록 지연 생성 모듈로 분리하고, `store.ts`의 `createJob`/`getJob`/`updateJob`/`updateStep`을 전부 async Supabase 쿼리로 재작성했다. 호출부(`runJob.ts`, API 라우트 3곳)에 `await`를 전파했다.
- `categoryResults`는 재계산하지 않고 `scan_jobs.category_results_json`에 그대로 저장하기로 결정 — 재계산이 불가능한 데이터는 "파생 데이터는 저장하지 않는다"는 일반 원칙보다 정확성을 우선했다.
- RLS는 두 테이블 모두 활성화하되 anon/authenticated용 정책은 추가하지 않는 "기본 거부" 방식을 택했다. 브라우저가 Supabase를 직접 호출하지 않고 항상 서버 라우트(서비스 role 키)를 거치는 구조라, 세션 기반 소유권 정책보다 단순하면서도 더 안전했다.
- 깨져 있던 다운로드 링크를 실제 경로로 수정. `.gitignore`에 `!.env.example` 예외를 추가.
- 실제 Supabase 프로젝트가 없는 상태에서 먼저 코드/마이그레이션만 준비하고, 사용자가 나중에 프로젝트를 만들고 `.env`에 키를 넣어준 뒤 곧바로 `POST /api/scans` → 상태 폴링 → `GET .../results` → `GET .../report` 전체 흐름과 실제 DB row까지 직접 조회해 검증했다.

**회고**:
- "스키마/코드 먼저, 연동은 나중"으로 작업을 쪼갠 선택이 잘 맞았다 — 코드 리뷰로 먼저 검증 가능한 부분(타입체크/빌드/마이그레이션 SQL)과, 실제 키가 있어야만 검증 가능한 부분(DB 쓰기/읽기)을 분리해서 각각 적절한 시점에 확인했다.
- `.gitignore`의 광범위한 패턴(`.env*`)은 의도치 않게 템플릿 파일까지 묻어버릴 수 있다. 새 파일을 추가할 때는 `git status`/`git check-ignore -v`로 실제로 추적되는지 항상 확인해야 한다.
- 데이터 저장 설계에서 "재계산 가능한가"를 섣불리 가정하지 말 것 — 외부 도구(Lighthouse)가 주는 원점수처럼, 같은 입력으로도 재현이 보장되지 않는 값은 그대로 저장하는 게 맞다.

---

## 2026-11-29 — Phase 2: Lighthouse·axe-core·SEO 기반 실제 진단 파이프라인 구현

**현황**: 메인 UI와 결과 화면은 있었지만 `store.ts`가 샘플 하드코딩 데이터만 반환하고 있었다. 이번 작업으로 URL을 실제로 진단하는 로직을 처음 연결했다.

**해결**: Playwright로 대상 페이지를 한 번 로드한 뒤, 그 페이지를 공유해 Lighthouse(성능), axe-core(접근성), 정적 DOM/HTTP 체크(SEO: title/description/canonical/구조화 데이터/robots.txt/sitemap.xml)를 순차 실행하고 공통 `CheckResult` 스키마로 정규화했다. SSRF 방지(사설 IP·루프백 차단)도 이 단계에서 함께 넣었다.

**회고**: 세 검사 도구가 하나의 Playwright 페이지/컨텍스트를 공유하는 구조라, 이후(Phase 3 테스트 단계에서) 한 도구의 실행 순서나 리소스 경쟁이 다른 도구에 영향을 줄 수 있다는 게 드러났다(→ 2026-11-30 axe-core 항목 참고). 처음부터 각 검사를 서로 영향 주지 않게 격리했다면 더 좋았을 것.

---

## 2026-11-09 — 프로젝트 초기 세팅 및 메인 UI

**현황**: `사이트렌 기획서.pdf`를 기반으로 PRD(`PRD.md`)와 API/스키마 설계(`docs/API.md`)를 먼저 문서화하고, 그 위에 Next.js(App Router) + TypeScript + Tailwind 프로젝트를 세팅했다. 메인 페이지와 공통 UI 컴포넌트(헤더/푸터/상태 배지/진행 표시 등)를 구현해 "URL 입력 → 결과 화면"의 뼈대를 먼저 완성했다.

**회고**: 코드를 쓰기 전에 PRD와 Supabase 스키마를 먼저 문서로 설계해둔 것이, Phase 3에서 실제 마이그레이션을 작성할 때 처음부터 다시 설계하지 않고 문서를 그대로 구현으로 옮기기만 하면 되게 해줬다.
