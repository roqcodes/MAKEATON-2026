import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AppLanguage } from "@/constants/i18n";

export type FarmerProfile = {
  name: string;
  phone: string;
  village: string;
};

type AppState = {
  onboardingCompleted: boolean;
  languageChosen: boolean;
  language: AppLanguage;
  profile: FarmerProfile | null;
  _hasHydrated: boolean;
  setLanguage: (language: AppLanguage) => void;
  markLanguageChosen: () => void;
  setProfile: (profile: FarmerProfile) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingCompleted: false,
      languageChosen: false,
      language: "hi",
      profile: null,
      _hasHydrated: false,
      setLanguage: (language) => set({ language }),
      markLanguageChosen: () => set({ languageChosen: true }),
      setProfile: (profile) => set({ profile }),
      completeOnboarding: () => set({ onboardingCompleted: true }),
      resetOnboarding: () =>
        set({
          onboardingCompleted: false,
          languageChosen: false,
          profile: null,
          language: "hi",
        }),
    }),
    {
      name: "agrigrid-app",
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted, version) => {
        const state = persisted as Partial<AppState> | undefined;
        if (!state || version < 2) {
          return {
            ...state,
            languageChosen: false,
          };
        }
        return state as AppState;
      },
      partialize: (state) => ({
        onboardingCompleted: state.onboardingCompleted,
        languageChosen: state.languageChosen,
        language: state.language,
        profile: state.profile,
      }),
    },
  ),
);