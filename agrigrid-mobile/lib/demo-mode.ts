import { isExplicitDemoMode, useLiveBackend } from "@/constants/app-config";

export type DataSource = "live" | "seed";

export function resolveDataSource(liveAttemptFailed?: boolean): DataSource {
  if (!useLiveBackend || liveAttemptFailed) return "seed";
  return "live";
}

export function isSeedFallbackExperience() {
  return !useLiveBackend || isExplicitDemoMode;
}