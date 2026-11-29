import { Download } from "lucide-react";

type ReportDownloadButtonProps = {
  reportUrl?: string;
  label?: string;
};

export default function ReportDownloadButton({
  reportUrl = "#",
  label = "Markdown 다운로드",
}: ReportDownloadButtonProps) {
  return (
    <div className="panel download-card p-[18px]">
      <h3 className="mb-3.5 text-[13px] font-semibold text-foreground">Take your report with you</h3>
      <p className="mb-3.5 text-[10px] text-muted-foreground">
        진단 결과와 근거, 권장 조치를 Markdown 파일로 저장하고 팀과 공유하세요.
      </p>
      <a
        href={reportUrl}
        download
        className="btn-gradient flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-[11px] font-extrabold"
      >
        <Download className="size-3.5" aria-hidden="true" />
        {label}
      </a>
    </div>
  );
}
