export const customerKinds = ["farmer", "commercial"] as const;
export type CustomerKind = (typeof customerKinds)[number];

export const languagePreferences = ["hi", "en"] as const;
export type LanguagePreference = (typeof languagePreferences)[number];

export type Village = {
  id: string;
  organizationId: string;
  name: string;
  district: string | null;
  travelMinutesFromYard: number | null;
};

export type FarmerGroup = {
  id: string;
  organizationId: string;
  name: string;
  /** Primary village (first of `villageIds`) kept for backward compatibility. */
  villageId: string | null;
  /** All villages covered by this farmer society. */
  villageIds: string[];
  leaderCustomerId: string | null;
  leaderName: string | null;
  agreedDiscountBps: number;
};

export type PricingAgreement = {
  id: string;
  organizationId: string;
  serviceCatalogItemId: string;
  farmerGroupId: string | null;
  customerId: string | null;
  unit: string;
  rateInr: number;
  validFrom: string | null;
  validTo: string | null;
};

export type Customer = {
  id: string;
  organizationId: string;
  kind: CustomerKind;
  displayName: string;
  phone: string | null;
  whatsappPhone: string | null;
  villageId: string | null;
  farmerGroupId: string | null;
  languagePreference: LanguagePreference;
  notes: string | null;
  photoDataUrl?: string;
  createdAt: string;
  updatedAt: string;
  /** Read-only flag until finance phase */
  hasBalance?: boolean;
};

export type Field = {
  id: string;
  organizationId: string;
  customerId: string;
  villageId: string | null;
  label: string | null;
  areaAcres: number;
  enteredUnit: string | null;
  enteredValue: number | null;
  bighaFactorUsed: number | null;
  cropSeason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ServiceCatalogItem = {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  defaultUnit: string;
  defaultRateInr: number;
  requiresOperator: boolean;
  requiresTractor: boolean;
  isActive: boolean;
  resourceRequirements?: Record<string, unknown> | null;
};

export type ServiceRequest = {
  id: string;
  organizationId: string;
  enquiryId: string;
  customerId: string;
  serviceCatalogItemId: string;
  fieldId: string | null;
  estimatedQuantity: number | null;
  preferredDate: string | null;
  status: "draft";
  createdAt: string;
};