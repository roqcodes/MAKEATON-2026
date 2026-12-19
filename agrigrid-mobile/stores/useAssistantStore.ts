import { create } from "zustand";
import type { AssistantPhase, VoiceBookingDraft } from "@/lib/assistant/demo-agent";

type AssistantState = {
  phase: AssistantPhase;
  badge: string;
  primary: string;
  secondary: string;
  textMode: boolean;
  voiceDraft: VoiceBookingDraft | null;
  setPresentation: (
    patch: Partial<
      Pick<AssistantState, "phase" | "badge" | "primary" | "secondary" | "voiceDraft">
    >,
  ) => void;
  setTextMode: (value: boolean) => void;
  reset: () => void;
};

const initial = {
  phase: "ready" as AssistantPhase,
  badge: "",
  primary: "",
  secondary: "",
  textMode: false,
  voiceDraft: null as VoiceBookingDraft | null,
};

export const useAssistantStore = create<AssistantState>((set) => ({
  ...initial,
  setPresentation: (patch) => set((s) => ({ ...s, ...patch })),
  setTextMode: (textMode) => set({ textMode }),
  reset: () => set(initial),
}));