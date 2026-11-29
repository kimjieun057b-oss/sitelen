import PageContainer from "@/components/layout/PageContainer";
import Spinner from "@/components/ui/Spinner";

// This is Next.js's static Suspense fallback for the very first navigation —
// it cannot receive props, so it can't reflect a specific job's real progress.
// The live, step-by-step progress view is rendered by `ScanJobView` (a client
// component that polls `/api/scans/:jobId`) once this flash of a skeleton is
// replaced by the actual page.
export default function ScanDetailLoading() {
  return (
    <PageContainer>
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 py-24">
        <Spinner label="진단 결과를 불러오는 중입니다" />
      </div>
    </PageContainer>
  );
}
