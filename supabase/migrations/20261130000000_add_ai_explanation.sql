-- Phase 4: AI 해석(provider adapter) 결과 저장
-- 설계 근거: PRD.md §9 Phase 4, docs/API.md §6.1
--
-- AI가 생성한 설명은 scan_results(원본 검사 근거)와 완전히 분리된 컬럼에
-- 저장한다. null이면 아직 생성되지 않았다는 뜻이고, 사용자가 명시적으로
-- 요청(POST /api/scans/:jobId/explain)했을 때만 채워진다.

alter table scan_jobs
  add column if not exists ai_explanation_json jsonb;
