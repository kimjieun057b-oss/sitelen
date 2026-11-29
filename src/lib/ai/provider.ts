import { CloudflareWorkersAiProvider } from "@/lib/ai/providers/cloudflare-workers-ai";
import type { AiProvider } from "@/lib/ai/types";

let cachedProvider: AiProvider | null = null;

export function getAiProvider(): AiProvider {
  if (!cachedProvider) {
    cachedProvider = new CloudflareWorkersAiProvider();
  }
  return cachedProvider;
}
