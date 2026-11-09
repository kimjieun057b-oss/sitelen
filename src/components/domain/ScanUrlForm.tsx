"use client";

import type { FormEvent } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type ScanUrlFormProps = {
  onSubmit?: (url: string) => void;
  loading?: boolean;
};

export default function ScanUrlForm({ onSubmit, loading }: ScanUrlFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const url = formData.get("targetUrl");
    if (typeof url === "string") {
      onSubmit?.(url);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
      <Label htmlFor="targetUrl" className="sr-only">
        진단할 웹사이트 URL
      </Label>
      <Input
        id="targetUrl"
        name="targetUrl"
        type="url"
        placeholder="https://example.com"
        required
        className="h-12 flex-1 rounded-full border-border/70 bg-background/80 px-5 text-base shadow-sm backdrop-blur-sm"
      />
      <Button
        type="submit"
        disabled={loading}
        className="h-12 rounded-full px-6 text-base"
      >
        {loading ? "진단 준비 중" : "무료로 진단 시작"}
      </Button>
    </form>
  );
}
