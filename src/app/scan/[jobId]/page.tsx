import PageContainer from "@/components/layout/PageContainer";
import ScanJobView from "@/components/domain/ScanJobView";

export default async function ScanDetailPage({ params }: PageProps<"/scan/[jobId]">) {
  const { jobId } = await params;

  return (
    <PageContainer>
      <ScanJobView jobId={jobId} />
    </PageContainer>
  );
}
