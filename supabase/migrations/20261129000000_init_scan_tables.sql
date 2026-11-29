-- Phase 3: scan_jobs / scan_results
-- 설계 근거: docs/API.md §6.1-6.2, §6.8
--
-- 접근 정책: 브라우저는 Supabase를 직접 호출하지 않고 Next.js 서버 라우트
-- (서비스 role 키)를 통해서만 접근한다. 두 테이블 모두 RLS를 활성화하고
-- anon/authenticated용 정책은 추가하지 않는다 — 기본적으로 모두 거부되며,
-- 서버 코드가 쓰는 서비스 role 키는 Postgres BYPASSRLS 속성으로 정상 동작한다.
-- user_id / anonymous_token은 향후 인증·이력 조회 기능을 위해 스키마에는
-- 남겨두지만, 이번 Phase에서는 항상 NULL이다.

create extension if not exists pgcrypto;

create table if not exists scan_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  anonymous_token text,
  target_url text not null,
  requested_checks text[] not null,
  status text not null check (status in ('queued', 'running', 'completed', 'failed', 'partial')),
  steps_json jsonb not null default '[]'::jsonb,
  category_results_json jsonb not null default '[]'::jsonb,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists scan_jobs_user_id_created_at_idx on scan_jobs (user_id, created_at desc);
create index if not exists scan_jobs_anonymous_token_idx on scan_jobs (anonymous_token);

create table if not exists scan_results (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references scan_jobs(id) on delete cascade,
  check_id text not null,
  category text not null check (category in ('performance', 'seo', 'accessibility', 'security', 'aeo')),
  severity text not null check (severity in ('low', 'medium', 'high')),
  evidence_json jsonb not null,
  recommendation text not null,
  status text not null check (status in ('found', 'improved', 'unresolved', 'unverifiable')),
  verification_method text not null,
  tool_version text not null,
  created_at timestamptz not null default now()
);

create index if not exists scan_results_job_id_idx on scan_results (job_id);
create index if not exists scan_results_job_id_category_idx on scan_results (job_id, category);

alter table scan_jobs enable row level security;
alter table scan_results enable row level security;
