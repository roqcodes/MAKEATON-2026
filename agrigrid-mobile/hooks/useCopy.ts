import { t, type AppLanguage } from "@/constants/i18n";
import { useAppStore } from "@/stores/useAppStore";

export function useCopy() {
  const language: AppLanguage = useAppStore((s) => s.language);
  return (key: Parameters<typeof t>[0]) => t(key, language);
}