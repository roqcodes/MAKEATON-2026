import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AppLanguage } from "@/constants/i18n";

export type FarmerAddress = {
  line1: string;
  stateIso: string;
  stateName: string;
  cityName: string;
};

export type FarmerProfile = {
  name: string;
  phone: string;
  address: FarmerAddress;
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
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<AppState> & {
          profile?: (FarmerProfile & { village?: string }) | null;
        };
        let next: Partial<AppState> = { ...state };
        if (version < 2) {
          next = { ...next, languageChosen: false };
        }
        if (version < 3 && next.profile && !("address" in next.profile)) {
          const legacy = next.profile as { name: string; phone: string; village?: string };
          const legacyVillage =
            typeof legacy.village === "string" ? legacy.village.trim() : "";
          next.profile = {
            name: legacy.name,
            phone: legacy.phone,
            address: {
              line1: legacyVillage,
              stateIso: "",
              stateName: "",
              cityName: "",
            },
          };
        }
        return next as AppState;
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