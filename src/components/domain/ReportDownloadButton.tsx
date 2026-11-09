type ReportDownloadButtonProps = {
  reportUrl?: string;
  label?: string;
};

export default function ReportDownloadButton({
  reportUrl = "#",
  label = "Markdown 보고서 다운로드",
}: ReportDownloadButtonProps) {
  return (
    <a href={reportUrl} download>
      {label}
    </a>
  );
}
