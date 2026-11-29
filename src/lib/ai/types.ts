import type { ScanJob } from "@/lib/scan/types";

export type AiExplanation = {
  text: string;
  provider: string;
  model: string;
  generatedAt: string;
};

export interface AiProvider {
  explainScan(job: ScanJob): Promise<AiExplanation>;
}
