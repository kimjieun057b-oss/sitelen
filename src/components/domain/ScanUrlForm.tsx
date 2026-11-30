"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Label } from "@/components/ui/label";
import ErrorMessage from "@/components/common/ErrorMessage";

export default function ScanUrlForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const targetUrl = formData.get("targetUrl");
    if (typeof targetUrl !== "string" || targetUrl.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUrl }),
      });
      const body = await response.json();

      if (!response.ok) {
        setError(body?.error?.message ?? "진단을 시작하지 못했습니다.");
        setLoading(false);
        return;
      }

      router.push(`/scan/${body.data.jobId}`);
      // Next.js의 라우터 캐시가 이전 화면의 컴포넌트 상태를 그대로 보존했다가
      // 뒤로가기 시 복원하는 경우가 있어, 여기서 미리 로딩 상태를 풀어 둔다.
      // (안 풀어두면 뒤로가기로 돌아왔을 때 버튼이 "진단 준비 중"에 멈춰 있게 됨)
      setLoading(false);
    } catch {
      setError("서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.");
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <form onSubmit={handleSubmit} className="scan-box flex flex-col gap-2 p-[9px] sm:flex-row">
        <Label htmlFor="targetUrl" className="sr-only">
          진단할 웹사이트 URL
        </Label>
        <input
          id="targetUrl"
          name="targetUrl"
          type="url"
          placeholder="https://yourwebsite.com"
          required
          disabled={loading}
          className="min-w-0 flex-1 bg-transparent px-[17px] py-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60 sm:py-0"
        />
        <button
          type="submit"
          disabled={loading}
          className="btn-gradient flex shrink-0 items-center justify-center gap-2 rounded-[11px] px-[22px] py-3.5 text-base font-semibold"
        >
          {loading ? "진단 준비 중" : "무료 진단 시작"}
          {!loading && <ArrowRight className="size-4" aria-hidden="true" />}
        </button>
      </form>
      {error && <ErrorMessage title="진단을 시작할 수 없습니다" message={error} />}
    </div>
  );
}
