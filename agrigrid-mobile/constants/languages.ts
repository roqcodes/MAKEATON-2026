import type { AppLanguage } from "@/constants/i18n";

export type IndiaLanguage = {
  id: string;
  nativeName: string;
  englishName: string;
  /** Wired into the app copy. Others are listed and marked coming soon. */
  code?: AppLanguage;
};

/** English plus the Eighth Schedule languages — the major languages of India. */
export const INDIA_LANGUAGES: IndiaLanguage[] = [
  { id: "en", code: "en", nativeName: "English", englishName: "English" },
  { id: "hi", code: "hi", nativeName: "हिंदी", englishName: "Hindi" },
  { id: "ml", code: "ml", nativeName: "മലയാളം", englishName: "Malayalam" },
  { id: "as", nativeName: "অসমীয়া", englishName: "Assamese" },
  { id: "bn", nativeName: "বাংলা", englishName: "Bengali" },
  { id: "brx", nativeName: "बड़ो", englishName: "Bodo" },
  { id: "doi", nativeName: "डोगरी", englishName: "Dogri" },
  { id: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati" },
  { id: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada" },
  { id: "ks", nativeName: "कॉशुर", englishName: "Kashmiri" },
  { id: "kok", nativeName: "कोंकणी", englishName: "Konkani" },
  { id: "mai", nativeName: "मैथिली", englishName: "Maithili" },
  { id: "mni", nativeName: "মৈতৈলোন্", englishName: "Manipuri" },
  { id: "mr", nativeName: "मराठी", englishName: "Marathi" },
  { id: "ne", nativeName: "नेपाली", englishName: "Nepali" },
  { id: "or", nativeName: "ଓଡ଼ିଆ", englishName: "Odia" },
  { id: "pa", nativeName: "ਪੰਜਾਬੀ", englishName: "Punjabi" },
  { id: "sa", nativeName: "संस्कृतम्", englishName: "Sanskrit" },
  { id: "sat", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", englishName: "Santali" },
  { id: "sd", nativeName: "سنڌي", englishName: "Sindhi" },
  { id: "ta", nativeName: "தமிழ்", englishName: "Tamil" },
  { id: "te", nativeName: "తెలుగు", englishName: "Telugu" },
  { id: "ur", nativeName: "اردو", englishName: "Urdu" },
];

const FUNCTIONAL: AppLanguage[] = ["en", "hi", "ml"];

/** Shown as selectable cards on first screen — full app copy. */
export const PRIMARY_LANGUAGE_CARDS = INDIA_LANGUAGES.filter(
  (item): item is IndiaLanguage & { code: AppLanguage } => Boolean(item.code),
);

/** Major languages listed as coming-soon cards (fits one screen, no scroll). */
export const COMING_SOON_LANGUAGE_CARDS: IndiaLanguage[] = [
  { id: "bn", nativeName: "বাংলা", englishName: "Bengali" },
  { id: "ta", nativeName: "தமிழ்", englishName: "Tamil" },
  { id: "te", nativeName: "తెలుగు", englishName: "Telugu" },
  { id: "mr", nativeName: "मराठी", englishName: "Marathi" },
  { id: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati" },
  { id: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada" },
];

export function languageNativeName(code: AppLanguage) {
  return INDIA_LANGUAGES.find((item) => item.code === code)?.nativeName ?? "English";
}

export function nextFunctionalLanguage(current: AppLanguage): AppLanguage {
  const index = FUNCTIONAL.indexOf(current);
  return FUNCTIONAL[(index + 1) % FUNCTIONAL.length] ?? "en";
}
