/** MP Indore default — matches agrigrid-erp org bigha factor (0.625 acres per bigha). */
export const DEFAULT_BIGHA_FACTOR = 0.625;

export function acresFromBigha(bigha: number, factor = DEFAULT_BIGHA_FACTOR) {
  return Math.round(bigha * factor * 100) / 100;
}

export function bighaFromAcres(acres: number, factor = DEFAULT_BIGHA_FACTOR) {
  return Math.round((acres / factor) * 10) / 10;
}

export function formatArea(
  acres: number,
  bigha: number,
  lang: "en" | "hi" | "ml",
): string {
  if (lang === "hi") return `${acres} एकड़ (${bigha} बीघा)`;
  if (lang === "ml") return `${acres} ഏക്കർ (${bigha} ബിഘ)`;
  return `${acres} Acres (${bigha} Bigha)`;
}