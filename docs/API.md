# SITELEN API & 스키마 설계

> 기준 문서: [PRD.md](PRD.md)
> 범위: REST API 엔드포인트 설계 + Supabase(Postgres) 스키마 상세 설계
> 작성일: 2026-11-09

---

## 1. 공통 규칙

### 1.1 기본 정보
- Base URL: `/api` (Next.js App Router Route Handlers, `src/app/api/**/route.ts`)
- 포맷: `application/json` (보고서 다운로드만 `text/markdown`)
- 인증: 기본 URL 진단은 비로그인 허용. 이력 조회, GitHub 연동, 코드 개선, 평가 실험은 Supabase Auth 세션 필요.
- 인증 방식: Supabase Auth 세션 쿠키(SSR) → Route Handler에서 `supabase.auth.getUser()`로 검증.

### 1.2 응답 포맷

**성공**
```json
{
  "data": { },
  "meta": { "requestId": "uuid" }
}
```

**실패**
```json
{
  "error": {
    "code": "SCAN_TARGET_INVALID",
    "message": "허용되지 않는 URL입니다.",
    "details": {}
  },
  "meta": { "requestId": "uuid" }
}
```

### 1.3 공통 에러 코드

| code | HTTP | 의미 |
|---|---|---|
| `VALIDATION_ERROR` | 400 | 요청 바디/파라미터 검증 실패 (zod) |
| `UNAUTHORIZED` | 401 | 인증 필요 |
| `FORBIDDEN` | 403 | 소유권 없음 (RLS 위반 포함) |
| `NOT_FOUND` | 404 | 리소스 없음 |
| `SSRF_BLOCKED` | 400 | localhost/사설 IP/메타데이터 주소 등 차단 대상 |
| `RATE_LIMITED` | 429 | 요청 빈도·동시 실행 한도 초과 |
| `TOOL_EXECUTION_FAILED` | 502 | 외부 검사 도구/모델 호출 실패 |
| `AI_PROVIDER_ERROR` | 502 | AI 해석 provider adapter 호출 실패 |
| `INTERNAL_ERROR` | 500 | 기타 서버 오류 |

### 1.4 레이트 리밋 / 비용 한도
- 비로그인 IP 기준: 진단 요청 N회/분 (초기값 5회/분, 설정값으로 분리).
- 로그인 사용자: `improvement_runs`, `evaluation_runs`는 동시 실행 1건/사용자, 일일 횟수 제한.
- 모든 한도는 `rate_limit_events` 테이블 또는 Upstash 등 외부 스토어로 추후 분리 가능하도록 서비스 레이어에서 추상화.

---

## 2. 진단(Scan) API — 경로 A

### 2.1 `POST /api/scans`
URL 진단을 시작한다.

**Request**
```json
{
  "targetUrl": "https://example.com",
  "requestedChecks": ["performance", "seo", "accessibility", "security", "aeo"]
}
```

**처리**
1. `targetUrl` 스킴/형식 검증 (zod + URL 파싱).
2. DNS 조회 후 사설 IP·루프백·링크로컬·클라우드 메타데이터 주소(169.254.169.254 등) 차단 → `SSRF_BLOCKED`.
3. 리다이렉트 발생 시 목적지 재검증(최대 리다이렉트 횟수 제한).
4. `scan_jobs` row 생성 (`status: queued`) 후 비동기 실행 트리거.

**Response 201**
```json
{ "data": { "jobId": "uuid", "status": "queued" } }
```

### 2.2 `GET /api/scans/:jobId`
진단 작업 상태 조회(폴링용).

**Response 200**
```json
{
  "data": {
    "jobId": "uuid",
    "targetUrl": "https://example.com",
    "status": "running",
    "requestedChecks": ["performance", "seo"],
    "createdAt": "2026-11-09T01:00:00Z",
    "finishedAt": null
  }
}
```
`status`: `queued | running | completed | failed | partial`

### 2.3 `GET /api/scans/:jobId/results`
정규화된 진단 결과 목록.

**Response 200**
```json
{
  "data": [
    {
      "checkId": "seo.meta-description",
      "category": "seo",
      "severity": "medium",
      "evidence": { "found": false, "selector": "head > meta[name=description]" },
      "recommendation": "150~160자 내외의 description을 추가하세요.",
      "status": "found",
      "verificationMethod": "static-html-parse",
      "toolVersion": "sitelen-seo-checker@0.1.0",
      "timestamp": "2026-11-09T01:00:30Z"
    }
  ]
}
```

### 2.4 `GET /api/scans/:jobId/report`
Markdown 보고서 다운로드. `Content-Type: text/markdown`, `Content-Disposition: attachment`. `job.aiExplanation`이 있으면 본문에 "AI 해석(참고용)" 섹션을 포함.

### 2.5 `GET /api/scans` (인증 필요)
로그인 사용자의 진단 이력 목록. 페이지네이션(`?cursor=`, `?limit=`).

### 2.6 `POST /api/scans/:jobId/explain` (Phase 4)
AI 해석(provider adapter, 현재 구현: Cloudflare Workers AI)을 생성한다. 자동 호출되지 않고 사용자가 명시적으로 요청했을 때만 호출. 이미 생성된 설명이 있으면 재호출 없이 그대로 반환.

**처리**
1. job 조회 — 없으면 `NOT_FOUND`, `queued`/`running`이면 `VALIDATION_ERROR`(409).
2. `scan_jobs.ai_explanation_json`에 값이 있으면 그대로 반환.
3. 없으면 provider adapter(`src/lib/ai/provider.ts`)를 호출해 생성 후 저장. 제공자 호출 실패는 `AI_PROVIDER_ERROR`(502).

**Response 200**
```json
{
  "data": {
    "aiExplanation": {
      "text": "...",
      "provider": "cloudflare-workers-ai",
      "model": "@cf/meta/llama-3.1-8b-instruct",
      "generatedAt": "2026-11-30T00:00:00Z"
    }
  }
}
```

---

## 3. GitHub 연동 API — 경로 B 준비 단계

### 3.1 `POST /api/github/install-callback`
GitHub App 설치 콜백(installation_id 수신) 처리 후 `github_connections` upsert.

### 3.2 `GET /api/github/repos`
연결된 installation 기준으로 접근 가능한 저장소 목록 조회 (GitHub API 프록시, 토큰은 서버에서만 사용).

### 3.3 `POST /api/github/connections`
사용자가 특정 저장소를 Sitelen 프로젝트에 연결.

```json
{ "installationId": 12345, "repoFullName": "user/repo" }
```

### 3.4 `DELETE /api/github/connections/:id`
연결 해제 (토큰 폐기 포함).

---

## 4. 코드 개선(Improvement) API — 하네스 실행

### 4.1 `POST /api/improvements`
개선 작업을 요청한다. 하네스가 이 요청을 Task specification으로 변환해 실행한다.

**Request**
```json
{
  "scanJobId": "uuid",
  "githubConnectionId": "uuid",
  "checkIds": ["seo.meta-description", "a11y.img-alt"],
  "constraints": {
    "allowedPaths": ["app/**", "components/**"],
    "maxFilesChanged": 10,
    "maxRetries": 2
  }
}
```

**처리**
1. 소유권/권한 검증 (해당 scanJob, githubConnection이 요청자 소유인지).
2. `improvement_runs` row 생성 (`status: queued`).
3. 하네스 워커(별도 격리 실행 환경)에 작업 큐잉 — Vercel Function에서 직접 장시간 실행하지 않음(§2 PRD 참고).

**Response 202**
```json
{ "data": { "improvementRunId": "uuid", "status": "queued" } }
```

### 4.2 `GET /api/improvements/:id`
실행 상태 조회.

```json
{
  "data": {
    "improvementRunId": "uuid",
    "status": "verifying",
    "branchName": "sitelen/fix-seo-meta-20261109",
    "baseCommit": "a1b2c3d",
    "retryCount": 1,
    "duration": 42000
  }
}
```
`status`: `queued | planning | patching | validating | verifying | awaiting_approval | succeeded | failed | aborted`

### 4.3 `GET /api/improvements/:id/diff`
생성된 패치 diff 원문 반환 (unified diff 포맷).

### 4.4 `GET /api/improvements/:id/logs`
도구 호출 요약, 실패 이유 등 Observability 로그.

### 4.5 `POST /api/improvements/:id/approve`
사용자가 diff·검증 결과를 검토한 뒤 승인. 승인 시에만 PR 생성 또는 브랜치 push 진행 (자동 병합 금지 원칙).

```json
{ "action": "create_pr" }
```
`action`: `create_pr | discard`

### 4.6 `GET /api/improvements/:id/verification`
`verification_runs` 목록 (타입검사/린트/빌드/테스트/재진단 결과).

---

## 5. 하네스 평가(Evaluation) API — Phase 7

### 5.1 `POST /api/evaluations`
Baseline/Harness 비교 실험 실행.

```json
{
  "taskId": "fixture-seo-task-01",
  "modes": ["baseline", "harness"],
  "model": "provider-x/model-y",
  "repetitions": 5
}
```

### 5.2 `GET /api/evaluations/:id/results`
집계 지표 반환.

```json
{
  "data": {
    "baseline": { "successRate": 0.4, "regressionRate": 0.2, "avgRetries": 0, "avgDurationMs": 51000, "estimatedCost": 0.12 },
    "harness": { "successRate": 0.8, "regressionRate": 0.0, "avgRetries": 1.2, "avgDurationMs": 73000, "estimatedCost": 0.21 },
    "failureTaxonomy": { "wrong_patch": 3, "test_missing": 1, "tool_failure": 1 }
  }
}
```

---

## 6. Supabase 스키마 상세 설계

> RLS는 모든 테이블에서 기본 `deny`, 소유자 기반 정책을 명시적으로 추가한다. `scan_jobs`/`scan_results`는 비로그인 생성을 허용하되 `user_id IS NULL`인 row는 세션 토큰(또는 익명 UUID) 기반 소유권으로 조회를 제한한다.

### 6.1 `scan_jobs`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK, default `gen_random_uuid()` | |
| user_id | uuid | FK → `auth.users.id`, nullable | 비로그인 진단은 null |
| anonymous_token | text | nullable | 비로그인 사용자 결과 재조회용 토큰(쿠키) |
| target_url | text | not null | 진단 대상 URL |
| requested_checks | text[] | not null | 요청된 검사 카테고리 |
| status | text | not null, check in (`queued`,`running`,`completed`,`failed`,`partial`) | |
| steps_json | jsonb | not null, default `[]` | 진행 단계별 상태(폴링 UI용) |
| category_results_json | jsonb | not null, default `[]` | 카테고리별 점수·요약. 체크 결과만으로 재계산할 수 없는 Lighthouse 원점수를 포함하므로 그대로 저장 |
| ai_explanation_json | jsonb | nullable | Phase 4 AI 해석 결과(`{text, provider, model, generatedAt}`). null이면 아직 생성 안 됨. `scan_results`(원본 근거)와 분리된 컬럼 |
| error | text | nullable | 실패/부분 실패 시 사용자에게 보여줄 오류 메시지 |
| created_at | timestamptz | default `now()` | |
| finished_at | timestamptz | nullable | |

인덱스: `(user_id, created_at desc)`, `(anonymous_token)`

> Phase 3 구현 기준(`supabase/migrations/20261129000000_init_scan_tables.sql`): RLS는 두 테이블 모두 활성화하되 anon/authenticated 정책은 추가하지 않는다(기본 거부). 브라우저는 Supabase를 직접 호출하지 않고 Next.js 서버 라우트(서비스 role 키)를 통해서만 접근하기 때문이다. `user_id`/`anonymous_token`은 이번 Phase에서는 항상 `NULL`.

### 6.2 `scan_results`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| job_id | uuid | FK → `scan_jobs.id`, not null, on delete cascade | |
| check_id | text | not null | 예: `seo.meta-description` |
| category | text | not null, check in (`performance`,`seo`,`accessibility`,`security`,`aeo`) | |
| severity | text | not null, check in (`low`,`medium`,`high`) | |
| evidence_json | jsonb | not null | 관찰 근거 원문 |
| recommendation | text | not null | |
| status | text | not null, check in (`found`,`improved`,`unresolved`,`unverifiable`) | |
| verification_method | text | not null | |
| tool_version | text | not null | |
| created_at | timestamptz | default `now()` | |

인덱스: `(job_id)`, `(job_id, category)`

### 6.3 `artifacts`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| job_id | uuid | FK → `scan_jobs.id`, on delete cascade | |
| artifact_type | text | not null, check in (`report_md`,`lighthouse_raw`,`axe_raw`,`screenshot`) | |
| storage_path | text | not null | Supabase Storage 경로 |
| metadata_json | jsonb | nullable | |
| created_at | timestamptz | default `now()` | |

### 6.4 `github_connections`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| user_id | uuid | FK → `auth.users.id`, not null | |
| installation_id | bigint | not null | GitHub App installation ID |
| repo_id | bigint | not null | |
| repo_full_name | text | not null | |
| permissions_json | jsonb | nullable | 부여된 최소 권한 스냅샷 |
| created_at | timestamptz | default `now()` | |

제약: `unique (user_id, repo_id)`. **토큰은 이 테이블에 저장하지 않는다** — installation access token은 요청 시점에 GitHub API로 단기 발급해 서버 메모리에서만 사용.

### 6.5 `improvement_runs`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| scan_job_id | uuid | FK → `scan_jobs.id` | |
| github_connection_id | uuid | FK → `github_connections.id` | |
| user_id | uuid | FK → `auth.users.id`, not null | |
| base_commit | text | not null | |
| branch_name | text | not null | |
| task_spec_json | jsonb | not null | 허용 파일, 완료 조건, 금지 작업 등 |
| status | text | not null, check in (`queued`,`planning`,`patching`,`validating`,`verifying`,`awaiting_approval`,`succeeded`,`failed`,`aborted`) | |
| retry_count | int | default 0 | |
| duration_ms | int | nullable | |
| created_at | timestamptz | default `now()` | |
| updated_at | timestamptz | default `now()` | |

### 6.6 `verification_runs`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| improvement_run_id | uuid | FK → `improvement_runs.id`, on delete cascade | |
| test_type | text | not null, check in (`typecheck`,`lint`,`build`,`unit_test`,`rescan`) | |
| result | text | not null, check in (`pass`,`fail`,`skipped`) | |
| log_ref | text | nullable | 로그 저장 경로/참조 |
| duration_ms | int | not null | |
| created_at | timestamptz | default `now()` | |

### 6.7 `evaluation_runs`

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| task_id | text | not null | 고정 평가 과제 식별자 |
| mode | text | not null, check in (`baseline`,`harness`) | |
| model | text | not null | |
| harness_config_json | jsonb | nullable | mode=harness일 때만 |
| success | boolean | not null | |
| regression | boolean | not null | |
| retries | int | default 0 | |
| duration_ms | int | not null | |
| estimated_cost | numeric(10,4) | nullable | |
| failure_reason | text | nullable | failure taxonomy 값 |
| created_at | timestamptz | default `now()` | |

### 6.8 RLS 정책 요약

| 테이블 | 정책 |
|---|---|
| `scan_jobs` / `scan_results` / `artifacts` | `user_id = auth.uid()` 이거나 (`user_id is null` AND `anonymous_token`이 요청 쿠키와 일치) |
| `github_connections` | `user_id = auth.uid()` |
| `improvement_runs` / `verification_runs` | `user_id = auth.uid()` (verification_runs는 improvement_runs 조인으로 확인) |
| `evaluation_runs` | 관리자/실험 실행자만 (서비스 역할 또는 별도 `is_admin` 클레임) |

---

## 7. 참고
- [PRD.md](PRD.md) §6.3 하네스 설계, §7 리스크 참고.
- 실제 테이블 생성 시 Supabase 마이그레이션 파일(`supabase/migrations/*.sql`)로 관리하고 이 문서를 최신 상태로 동기화한다.
