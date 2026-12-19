export type PackageLineItem = {
  id: string;
  title: string;
  period: string;
  amountInr: number;
  catalogItemId?: string;
};

export type SeasonalPackage = {
  id: string;
  code: string;
  title: string;
  crop: string;
  savingsInr: number;
  lineItems: PackageLineItem[];
  listTotalInr: number;
  bundleTotalInr: number;
  groupDiscountInr: number;
  description: string;
};