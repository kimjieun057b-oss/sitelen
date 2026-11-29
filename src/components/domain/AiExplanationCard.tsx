"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import Spinner from "@/components/ui/Spinner";
import type { AiExplanation } from "@/lib/ai/types";

type AiExplanationCardProps = {
  jobId: string;
  initialExplanation: AiExplanation | null;
};

export default function AiExplanationCard({ jobId, initialExplanation }: AiExplanationCardProps) {
  const [explanation, setExplanation] = useState<AiExplanation | null>(initialExplanation);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/scans/${jobId}/explain`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body?.error?.message ?? "AI 설명을 생성하지 못했습니다.");
      }
      setExplanation(body.data.aiExplanation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI 설명을 생성하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel side-card p-[18px]">
      <h3 className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
        <Sparkles className="size-3.5" aria-hidden="true" />
        AI 해석
      </h3>
      <p className="mb-3.5 text-[10px] text-muted-foreground">
        AI가 생성한 참고용 설명이며, 위 검사 결과가 근거의 원본입니다.
      </p>

      {explanation && (
        <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-foreground/90">
          {explanation.text}
        </p>
      )}

      {!explanation && !loading && (
        <button
          type="button"
          onClick={handleGenerate}
          className="btn-soft flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 text-[11px] font-semibold"
        >
          <Sparkles className="size-3.5" aria-hidden="true" />
          AI 설명 보기
        </button>
      )}

      {loading && <Spinner label="AI 설명 생성 중..." />}

      {error && <p className="mt-2 text-[10px] text-[color:var(--tone-red)]">{error}</p>}
    </div>
  );
}
