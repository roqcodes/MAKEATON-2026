import type {
  Customer,
  FarmerGroup,
  Field,
  PricingAgreement,
  ServiceCatalogItem,
  ServiceRequest,
  Village,
} from "@/lib/domain/customers/types";
import type { CommunicationRecord, Enquiry } from "@/lib/domain/enquiries/types";
import { DEFAULT_BIGHA_FACTOR } from "@/lib/data/runtime";

const DHARTI_ORG_ID = "a1111111-1111-4111-8111-111111111111";

const ts = "2025-12-18T10:00:00.000Z";

export const demoVillages: Village[] = [
  { id: "v1", organizationId: DHARTI_ORG_ID, name: "Bilawali", district: "Indore", travelMinutesFromYard: 35 },
  { id: "v2", organizationId: DHARTI_ORG_ID, name: "Rajoda", district: "Indore", travelMinutesFromYard: 42 },
  { id: "v3", organizationId: DHARTI_ORG_ID, name: "Jhalaria", district: "Indore", travelMinutesFromYard: 28 },
  { id: "v4", organizationId: DHARTI_ORG_ID, name: "Pipliyahans", district: "Indore", travelMinutesFromYard: 55 },
  { id: "v5", organizationId: DHARTI_ORG_ID, name: "Betma", district: "Indore", travelMinutesFromYard: 48 },
];

export const demoFarmerGroups: FarmerGroup[] = [
  {
    id: "fg1",
    organizationId: DHARTI_ORG_ID,
    name: "Bilawali Sarpanch Group",
    villageId: "v1",
    villageIds: ["v1"],
    leaderCustomerId: null,
    leaderName: "Suresh Patidar",
    agreedDiscountBps: 500,
  },
];

export const demoCustomers: Customer[] = [
  {
    id: "c1",
    organizationId: DHARTI_ORG_ID,
    kind: "farmer",
    displayName: "Rajesh Patidar",
    phone: "9826012345",
    whatsappPhone: "9826012345",
    villageId: "v1",
    farmerGroupId: "fg1",
    languagePreference: "hi",
    notes: null,
    createdAt: ts,
    updatedAt: ts,
    hasBalance: true,
  },
  {
    id: "c2",
    organizationId: DHARTI_ORG_ID,
    kind: "farmer",
    displayName: "Meena Solanki",
    phone: "9826023456",
    whatsappPhone: null,
    villageId: "v3",
    farmerGroupId: null,
    languagePreference: "hi",
    notes: null,
    createdAt: ts,
    updatedAt: ts,
    hasBalance: false,
  },
  {
    id: "c3",
    organizationId: DHARTI_ORG_ID,
    kind: "farmer",
    displayName: "Vijay Kumar",
    phone: "9826034567",
    whatsappPhone: "9826034567",
    villageId: "v2",
    farmerGroupId: null,
    languagePreference: "hi",
    notes: null,
    createdAt: ts,
    updatedAt: ts,
    hasBalance: false,
  },
  {
    id: "c4",
    organizationId: DHARTI_ORG_ID,
    kind: "commercial",
    displayName: "Indore Agro Trading Co.",
    phone: "9826045678",
    whatsappPhone: null,
    villageId: null,
    farmerGroupId: null,
    languagePreference: "en",
    notes: "Bulk harvest contracts",
    createdAt: ts,
    updatedAt: ts,
    hasBalance: false,
  },
];

export const demoFields: Field[] = [
  {
    id: "f1",
    organizationId: DHARTI_ORG_ID,
    customerId: "c1",
    villageId: "v1",
    label: "North plot",
    areaAcres: 7.5,
    enteredUnit: "bigha",
    enteredValue: 12,
    bighaFactorUsed: DEFAULT_BIGHA_FACTOR,
    cropSeason: "Rabi wheat",
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: "f2",
    organizationId: DHARTI_ORG_ID,
    customerId: "c2",
    villageId: "v3",
    label: "Main field",
    areaAcres: 5,
    enteredUnit: "bigha",
    enteredValue: 8,
    bighaFactorUsed: DEFAULT_BIGHA_FACTOR,
    cropSeason: "Soybean",
    createdAt: ts,
    updatedAt: ts,
  },
];

export const demoCatalog: ServiceCatalogItem[] = [
  {
    id: "svc1",
    organizationId: DHARTI_ORG_ID,
    code: "TRACTOR_ROTAVATOR",
    name: "Tractor + Rotavator",
    description: "Primary tillage with rotavator attachment",
    defaultUnit: "hour",
    defaultRateInr: 1000,
    requiresOperator: true,
    requiresTractor: true,
    isActive: true,
    resourceRequirements: { machineKinds: ["tractor"], implement: "rotavator", minOperators: 1 },
  },
  {
    id: "svc2",
    organizationId: DHARTI_ORG_ID,
    code: "SEED_DRILL",
    name: "Seed Drill",
    description: "Wheat/soybean drilling",
    defaultUnit: "acre",
    defaultRateInr: 900,
    requiresOperator: true,
    requiresTractor: true,
    isActive: true,
    resourceRequirements: { machineKinds: ["tractor"], implement: "seed_drill", minOperators: 1 },
  },
  {
    id: "svc3",
    organizationId: DHARTI_ORG_ID,
    code: "COMBINE",
    name: "Combine Harvester",
    description: "Harvesting service",
    defaultUnit: "acre",
    defaultRateInr: 2000,
    requiresOperator: true,
    requiresTractor: false,
    isActive: true,
    resourceRequirements: { machineKinds: ["harvester"], minOperators: 1 },
  },
  {
    id: "svc4",
    organizationId: DHARTI_ORG_ID,
    code: "STRAW_REAPER",
    name: "Straw Reaper",
    description: "Post-harvest straw cutting",
    defaultUnit: "acre",
    defaultRateInr: 650,
    requiresOperator: true,
    requiresTractor: true,
    isActive: true,
    resourceRequirements: { machineKinds: ["tractor"], implement: "straw_reaper", minOperators: 1 },
  },
  {
    id: "svc5",
    organizationId: DHARTI_ORG_ID,
    code: "SMALL_TOOL",
    name: "Small Tools",
    description: "Sprayers, weeders, etc.",
    defaultUnit: "day",
    defaultRateInr: 300,
    requiresOperator: false,
    requiresTractor: false,
    isActive: true,
    resourceRequirements: { toolRental: true },
  },
];

export const demoPricingAgreements: PricingAgreement[] = [
  {
    id: "pa1",
    organizationId: DHARTI_ORG_ID,
    serviceCatalogItemId: "svc2",
    farmerGroupId: "fg1",
    customerId: null,
    unit: "acre",
    rateInr: 855,
    validFrom: "2025-10-01",
    validTo: "2026-04-30",
  },
];

export const demoEnquiries: Enquiry[] = [
  {
    id: "e1",
    organizationId: DHARTI_ORG_ID,
    channel: "missed_call",
    status: "open",
    customerId: null,
    phone: "9826099999",
    villageId: "v1",
    requestedService: null,
    preferredDate: null,
    notes: "Rang twice at 6:42 AM",
    missedCallAt: "2025-12-19T01:12:00.000Z",
    createdAt: "2025-12-19T01:12:00.000Z",
    updatedAt: "2025-12-19T01:12:00.000Z",
  },
  {
    id: "e2",
    organizationId: DHARTI_ORG_ID,
    channel: "phone",
    status: "open",
    customerId: "c1",
    phone: "9826012345",
    villageId: "v1",
    requestedService: "Seed Drill",
    preferredDate: "2025-12-22",
    notes: "Wants afternoon slot",
    missedCallAt: null,
    createdAt: "2025-12-18T14:00:00.000Z",
    updatedAt: "2025-12-18T14:00:00.000Z",
  },
  {
    id: "e3",
    organizationId: DHARTI_ORG_ID,
    channel: "walk_in",
    status: "converted",
    customerId: "c3",
    phone: "9826034567",
    villageId: "v2",
    requestedService: "Combine Harvester",
    preferredDate: "2025-12-25",
    notes: null,
    missedCallAt: null,
    createdAt: "2025-12-17T09:30:00.000Z",
    updatedAt: "2025-12-17T11:00:00.000Z",
  },
];

export const demoCommunications: CommunicationRecord[] = [
  {
    id: "cr1",
    organizationId: DHARTI_ORG_ID,
    enquiryId: "e2",
    bookingId: null,
    channel: "phone",
    direction: "outbound",
    body: "Callback — confirmed drill interest for 7.5 acres.",
    locale: "en",
    deliveryStatus: "logged",
    createdAt: "2025-12-18T15:00:00.000Z",
  },
];

export const demoServiceRequests: ServiceRequest[] = [
  {
    id: "sr1",
    organizationId: DHARTI_ORG_ID,
    enquiryId: "e3",
    customerId: "c3",
    serviceCatalogItemId: "svc3",
    fieldId: null,
    estimatedQuantity: 6,
    preferredDate: "2025-12-25",
    status: "draft",
    createdAt: "2025-12-17T11:00:00.000Z",
  },
];

export type Phase01DemoState = {
  villages: Village[];
  farmerGroups: FarmerGroup[];
  customers: Customer[];
  fields: Field[];
  catalog: ServiceCatalogItem[];
  pricingAgreements: PricingAgreement[];
  enquiries: Enquiry[];
  communications: CommunicationRecord[];
  serviceRequests: ServiceRequest[];
  bighaToAcreFactor: number;
  bookingCounter: number;
};

export function createInitialPhase01State(): Phase01DemoState {
  return {
    villages: structuredClone(demoVillages),
    farmerGroups: structuredClone(demoFarmerGroups),
    customers: structuredClone(demoCustomers),
    fields: structuredClone(demoFields),
    catalog: structuredClone(demoCatalog),
    pricingAgreements: structuredClone(demoPricingAgreements),
    enquiries: structuredClone(demoEnquiries),
    communications: structuredClone(demoCommunications),
    serviceRequests: structuredClone(demoServiceRequests),
    bighaToAcreFactor: DEFAULT_BIGHA_FACTOR,
    bookingCounter: 42,
  };
}