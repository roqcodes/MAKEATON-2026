import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { VoiceBookingDraft } from "@/lib/assistant/demo-agent";
import type { CatalogItem } from "@/lib/types/catalog";

export type AssistantChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: number;
  items?: CatalogItem[];
  booking?: VoiceBookingDraft;
};

type AssistantState = {
  messages: AssistantChatMessage[];
  talkBack: boolean;
  voiceDraft: VoiceBookingDraft | null;
  appendMessage: (message: AssistantChatMessage) => void;
  patchMessage: (id: string, patch: Partial<AssistantChatMessage>) => void;
  clearChat: () => void;
  setTalkBack: (value: boolean) => void;
  setVoiceDraft: (draft: VoiceBookingDraft | null) => void;
};

const MAX_MESSAGES = 40;

export const useAssistantStore = create<AssistantState>()(
  persist(
    (set, get) => ({
      messages: [],
      talkBack: true,
      voiceDraft: null,
      appendMessage: (message) =>
        set({ messages: [...get().messages, message].slice(-MAX_MESSAGES) }),
      patchMessage: (id, patch) =>
        set({
          messages: get().messages.map((message) =>
            message.id === id ? { ...message, ...patch } : message,
          ),
        }),
      clearChat: () => set({ messages: [], voiceDraft: null }),
      setTalkBack: (talkBack) => set({ talkBack }),
      setVoiceDraft: (voiceDraft) => set({ voiceDraft }),
    }),
    {
      name: "agrigrid-assistant-chat",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ messages: state.messages, talkBack: state.talkBack }),
    },
  ),
);
