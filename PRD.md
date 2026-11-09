# SITELEN PRD (Product Requirements Document)

> Diagnose · Improve · Verify
> 웹사이트 진단 · AI 코드 개선 · 하네스 검증 플랫폼
>
> 기준 문서: `사이트렌 기획서.pdf` (기술 스택 수정본 | Vercel + Supabase 중심)
> 작성일: 2026-11-09

---

## 1. 개요

### 1.1 한 줄 정의
Sitelen은 웹사이트의 성능·SEO·접근성·기본 보안·AEO/GEO 항목을 근거와 함께 진단하고, GitHub 저장소 코드를 안전하게 개선한 뒤 테스트와 재검증까지 수행하는 개발자용 플랫폼이다.

### 1.2 핵심 목표
진단 결과를 보여주는 데서 끝내지 않고, **AI가 제안·수정한 코드가 실제로 개선되었는지 테스트와 재검증으로 확인**한다.

### 1.3 차별점
검사 항목 수나 "AI가 코드를 수정한다"는 사실 자체가 차별점이 아니다. 차별점은 다음을 체계화하고 그 효과를 실험으로 보여주는 데 있다.
- 도구 실행 범위
- 변경 권한
- 검증 조건
- 제한된 재시도
- 실패 시 중단
- 변경 전후 비교

### 1.4 수정 범위 (본 수정본 기준)
- 배포: Vercel
- 데이터베이스: Supabase
- AI 추론 제공자: 별도 선택 항목(provider adapter)으로 분리

---

## 2. 목표와 원칙

### 2.1 목표
- URL만으로 시작할 수 있는 웹사이트 진단 MVP를 만든다.
- 각 결과에 **관찰 근거, 권장 조치, 판정 상태, 검증 방법**을 기록한다.
- GitHub 코드 수정은 별도 브랜치/격리 작업 공간에서 수행하고, 사용자가 diff와 테스트 결과를 검토하게 한다.
- 하네스 적용 전후를 동일 조건으로 비교해 성공률·회귀·재시도·실행 시간·비용을 측정한다.

### 2.2 원칙
- 확인 불가 항목은 "문제 없음"이 아니라 **"검증 불가"**로 표시한다.
- AEO/GEO는 관찰 가능한 웹 구조·콘텐츠 특성에 대한 휴리스틱 진단이며, 검색 노출이나 AI 인용을 보장하지 않는다.
- 핵심 진단의 신뢰성을 먼저 확보한 뒤 코드 개선과 고급 기능을 단계적으로 추가한다.

### 2.3 계정·API 키 방향
- 기본 URL 진단은 **비로그인**으로 시작하는 것을 목표로 한다. 이력 저장·GitHub 연결 시에만 인증을 추가한다.
- 사용자에게 개인 AI API 키 입력을 요구하지 않는 방향을 목표로 하되, AI 제공자의 무료 한도·비용·상용 이용 조건 확인 후 확정한다.

---

## 3. 대상 사용자

- 자신의 웹사이트/저장소를 진단하고 개선하려는 **개발자**
- 반복적인 성능·SEO·접근성 점검을 자동화하고 싶은 팀
- AI 코드 수정의 신뢰성(하네스 효과)을 실험적으로 확인하고 싶은 사용자

---

## 4. 기술 아키텍처

기본 웹 제품은 Next.js + TypeScript로 구현하고 Vercel에서 배포한다. 진단 작업과 결과는 Supabase Postgres에 저장한다. Supabase·Vercel은 데이터·배포 플랫폼이며 그 자체로 무료 AI 추론을 제공하지 않는다.

| 계층 | 기술 | 역할 / 메모 |
|---|---|---|
| Frontend | Next.js App Router, TypeScript, Tailwind CSS | 진단 입력, 결과 상세, 보고서 다운로드, diff와 테스트 결과 |
| 배포 | Vercel | Next.js 배포, Preview Deployment, 환경변수 관리. 플랜별 사용량·실행 한도 확인 필요 |
| DB | Supabase Postgres | 진단 작업, 결과, 작업 상태, 평가 실험 기록 |
| 인증(후속) | Supabase Auth | 초기 비로그인 진단 우선. 이력/GitHub 연결 필요 시 도입 |
| 파일(선택) | Supabase Storage | 보고서·로그 등 파일 저장. MVP에서는 필요 시에만 추가 |
| AI 추론 | Provider adapter로 분리 | 모델 제공자를 교체할 수 있도록 서버 측 호출 계층 분리 |
| 검사 도구 | Lighthouse, Playwright, axe-core | 성능·브라우저 동작·접근성. 실행 환경 호환성 사전 검증 필요 |
| 보안 도구 | HTTP 헤더 검사, OSV-Scanner / Semgrep 등 | URL 공개 설정 검사와 저장소 코드 분석을 구분 |
| GitHub | GitHub App / API | 최소 권한, 브랜치·PR 생성, 변경 검토 |
| 평가 | TypeScript 우선, Python 선택 | 평가·로그 분석에서 실질적 이점이 있을 때 Python/FastAPI 별도 도입 |

### 4.1 실행 환경 관련 주의
- Vercel Functions를 장시간 브라우저 자동화나 임의 코드 실행을 위한 범용 샌드박스로 가정하지 않는다. 실행 시간·메모리·런타임 제한을 확인한다.
- OS 의존 보안 도구와 사용자 코드 실행은 격리된 별도 실행 환경이 필요할 수 있다. Supabase Edge Functions에서도 모든 OS 기반 도구가 실행된다고 가정하지 않는다.
- AI API 키와 GitHub 토큰은 서버 환경변수/비밀 저장소에서만 관리하고 브라우저 번들이나 로그에 노출하지 않는다.

---

## 5. 제품 흐름 (User Flow)

### 5.1 경로 A — URL 진단

| 단계 | 동작 |
|---|---|
| 1 | 사용자가 공개 웹사이트 URL을 입력하고 진단을 시작한다. |
| 2 | 서버가 URL·DNS·리다이렉트 목적지를 검증하고 허용된 검사 도구를 실행한다. |
| 3 | 도구별 결과를 공통 스키마로 정규화하고 근거를 기록한다. |
| 4 | 필요 시 AI가 결과를 해석하고 우선순위를 설명하되 원본 증거는 유지한다. |
| 5 | 사용자는 결과를 확인하고 Markdown 보고서를 다운로드한다. |

### 5.2 경로 B — GitHub 코드 개선

| 단계 | 동작 |
|---|---|
| 1 | 사용자가 GitHub App을 연결하고 필요한 최소 권한을 부여한다. |
| 2 | 저장소·브랜치·개선 과제를 선택하고 작업 범위를 승인한다. |
| 3 | 시스템이 별도 브랜치 또는 격리된 작업 공간에서 코드를 준비한다. |
| 4 | AI가 수정 계획과 패치를 만든다. 하네스가 도구·파일 범위·실행 횟수를 제한한다. |
| 5 | 빌드·테스트·진단을 실행하고 로그와 diff를 수집한다. |
| 6 | 실패 시 제한적으로 재시도한다. 지속 실패 시 중단하고 자동 병합하지 않는다. |
| 7 | 사용자가 diff와 재검증 결과를 검토한 뒤 적용 또는 PR 생성을 결정한다. |

---

## 6. 기능 요구사항

### 6.1 진단 범위

| 영역 | 초기 검사 예시 | 한계 / 주의 |
|---|---|---|
| 성능 | Lighthouse 지표, 이미지·리소스 개선 후보 | 환경·네트워크에 따라 수치가 달라질 수 있음 |
| 기본 SEO | title, description, canonical, robots, sitemap, 구조화 데이터 | 존재 여부만으로 페이지 품질을 단정하지 않음 |
| 접근성 | axe-core, 이미지 대체 텍스트, 폼 레이블 | 자동 검사만으로 접근성 준수를 완전히 증명할 수 없음 |
| 보안 | HTTPS, 보안 헤더, 공개 설정·쿠키 관련 관찰 | URL만으로 코드 취약점을 완전히 판정할 수 없음 |
| AEO/GEO | 콘텐츠 구조, 명확한 답변 구성, 출처 단서, 크롤러 접근성 | AI 검색 노출·인용을 보장하지 않음 |

### 6.2 공통 결과 스키마

| 필드 | 의미 |
|---|---|
| checkId / category | 검사 식별자와 분류 |
| severity | 심각도 또는 우선순위 (기준 문서화) |
| evidence | 관찰값, URL, 코드 위치 또는 도구 출력 등 근거 |
| recommendation | 권장 개선 조치 |
| status | `found` / `improved` / `unresolved` / `unverifiable` 등 명시적 상태 |
| verificationMethod | 어떤 도구·테스트로 검증했는지 |
| toolVersion / timestamp | 도구 버전과 실행 시점 |

- 원본 도구 출력과 AI가 생성한 설명은 분리 저장한다.
- 검사 실패·미실행·확인 불가는 "문제 없음"과 다르게 표현한다.

### 6.3 하네스 (Harness)
하네스는 특정 프레임워크 이름이 아니라 **AI가 사용할 도구·권한·실행 조건·검증·복구를 제어하는 구조**다. TypeScript로 구현 가능하다.

| 구성 | Sitelen에서의 구현 |
|---|---|
| Task specification | 목표, 허용 파일·검사 범위, 완료 조건, 금지 작업 구조화 |
| Tool registry | 진단·파일 조회·패치·테스트 도구를 명시적으로 등록하고 권한 제한 |
| Execution boundary | 별도 브랜치/작업 공간, 시간·횟수 제한, 네트워크·파일 접근 제한 |
| Validation gates | 타입 검사, 린트, 빌드, 테스트, 기존 진단 재실행 |
| Retry policy | 실패 유형별 제한된 재시도, 최대 횟수와 중단 조건 |
| Recovery | 검증 실패 시 변경 미적용, 패치 폐기 또는 기준 커밋으로 복구 |
| Observability | 도구 호출 요약, 로그, diff, 실행 시간, 실패 이유 기록 |
| Human approval | 사용자가 diff와 검증 결과를 확인하기 전 자동 병합 금지 |

### 6.4 하네스 효과 평가 (실험 기능)

| 측정 항목 | 정의 / 해석 |
|---|---|
| Task success rate | 사전에 정한 완료 조건을 충족한 실행 비율 |
| Test pass rate | 빌드·테스트·재진단의 필수 게이트를 통과한 비율 |
| Regression rate | 기존에 통과하던 테스트/검사 결과가 나빠진 비율 |
| Retry count | 실패 후 재시도 횟수와 재시도 후 성공률 |
| Execution time | 요청부터 최종 판정까지 걸린 시간 |
| Estimated cost | 측정 가능한 API 사용량·컴퓨팅 비용 (추정치는 별도 표시) |
| Failure taxonomy | 권한 초과, 도구 실패, 잘못된 패치, 테스트 누락 등 실패 원인 |

**실험 절차**
- 재현 가능한 문제를 포함한 소규모 Next.js 테스트 저장소와 과제를 준비한다.
- Baseline: 하네스의 도구 통제·검증 흐름을 적용하지 않은 비교 조건 (안전상 위험한 권한은 두 조건 모두 제한).
- Harness 조건: 도구 허용 목록, 검증 게이트, 제한된 재시도, 복구 규칙 적용.
- 동일 모델·버전·초기 코드·과제·환경 유지, 반복 실행과 별도 보류 과제로 일반화 여부 확인.
- 실험 전 결과 수치를 단정하지 않고, 평가 기준·실행 로그·실패 사례를 함께 제시한다.

---

## 7. 데이터 모델 (Supabase 테이블 초안)

| 테이블 | 주요 필드 / 목적 |
|---|---|
| `scan_jobs` | id, target_url, status, created_at, finished_at, requested_checks — 진단 요청·상태 |
| `scan_results` | job_id, check_id, category, severity, evidence_json, recommendation, status — 정규화 결과 |
| `artifacts` | job_id, artifact_type, storage_path, metadata_json — 파일 산출물 참조 |
| `github_connections` | user_id, installation_id, repo_id — 연결 메타데이터 (비밀 토큰 직접 저장 최소화) |
| `improvement_runs` | job_id, base_commit, branch_name, status, retry_count, duration — 코드 개선 실행 |
| `verification_runs` | improvement_run_id, test_type, result, log_ref, duration_ms — 테스트·재진단 결과 |
| `evaluation_runs` | task_id, mode, model, harness_config, success, regression, retries, duration_ms, estimated_cost — 비교 실험 |

---

## 8. 비기능 요구사항 / 보안 통제

- **SSRF 방지**: localhost·사설 IP·메타데이터 주소 차단, DNS 및 리다이렉트 목적지 재검증, 요청 크기·시간 제한.
- **코드 실행**: 사용자 코드를 웹 요청 프로세스 안에서 직접 실행하지 않는다. 검증된 격리 환경에서만 실행한다.
- **GitHub**: 필요한 저장소만 허용하고 권한을 최소화한다. 기본 동작은 별도 브랜치와 PR 검토 중심으로 한다.
- **비용·남용 방지**: 요청 빈도, 동시 실행, 재시도 횟수, 작업별 비용·시간 한도를 설정한다.
- **데이터 보호**: 진단 URL·로그·저장소 정보의 수집 최소화, 보관 기간, 삭제 정책을 정의한다.

---

## 9. 구현 로드맵

| 단계 | 범위 | 완료 기준 |
|---|---|---|
| Phase 1 | Next.js UI와 URL 진단 요청·결과 화면 | URL 입력, 진행 상태, 결과 표시 |
| Phase 2 | Lighthouse·기본 SEO·axe-core 정규화 | 재현 가능한 결과와 근거가 공통 스키마로 기록 |
| Phase 3 | Supabase 저장·Markdown 보고서 | 진단 결과 저장 및 다운로드, 데이터 접근 정책 확인 |
| Phase 4 | AI 해석 provider adapter | AI 설명과 원본 근거 분리, API 키 서버 보관 |
| Phase 5 | 하네스 도구 제어·검증·재시도 | 작업 범위·종료 조건·실패 처리·로그 구현 |
| Phase 6 | GitHub 브랜치·diff·테스트 연동 | 사용자가 수정과 재검증 결과를 검토하고 적용 여부 결정 |
| Phase 7 | 하네스 효과 실험 | baseline/harness 비교 데이터와 실패 분석 제시 |

### 9.1 범위 관리
- 처음부터 모든 검사 영역을 정밀하게 구현하거나 완전 자동 수정을 목표로 하지 않는다.
- Phase 1~3에서 진단·보고서 신뢰성을 확보한 뒤 AI와 코드 수정을 연결한다.
- GitHub 자동 수정이 늦어져도 재현 가능한 진단·보고서·하네스 평가를 독립된 성과로 완성한다.

### 9.2 MVP 성공 기준
- URL 진단을 시작하고 성능·기본 SEO·접근성의 재현 가능한 결과를 확인한다.
- 근거와 판정 상태가 표시되고 Markdown 보고서를 내려받을 수 있다.
- Supabase 접근 정책과 서버 측 비밀 관리가 올바르게 적용된다.
- 최종 포트폴리오에서 GitHub 기반 수정, 검증·복구, 하네스 전후 비교 결과를 제시한다.

---

## 10. 리스크 및 대응

| 위험 | 대응 |
|---|---|
| Vercel 실행 한계 | 함수 시간·메모리·플랜 제한 확인. 장시간 작업·브라우저 자동화 분리 검토 |
| Supabase 권한 오류 | RLS 정책과 비로그인 데이터 접근, 사용자별 소유권 테스트 |
| AI 무료 한도/비용 | 제공자별 한도·상용 조건 확인, adapter로 교체 가능하게 설계 |
| AI 허위 설명 | 원본 증거 유지, 근거 없는 "개선 완료" 판정 금지 |
| AEO/GEO 과장 | 관찰 가능한 검사와 휴리스틱 한계 표시 |
| 범위 과다 | 핵심 진단·보고서부터 완료하고 고급 기능은 단계적으로 확장 |

---

## 11. 참고 문서

- Vercel Docs — https://vercel.com/docs
- Supabase Docs — https://supabase.com/docs
- Next.js Docs — https://nextjs.org/docs
- Google Search Central — https://developers.google.com/search/docs/appearance/ai-features
- OWASP ZAP Baseline Scan — https://www.zaproxy.org/docs/docker/baseline-scan/

---

> 본 PRD는 초기 설계안(`사이트렌 기획서.pdf`)을 PRD 형식으로 재구성한 문서입니다. 실제 요금·한도·런타임 호환성·보안 정책은 구현 및 배포 시점의 공식 문서와 프로토타입 결과를 바탕으로 재확인합니다.
