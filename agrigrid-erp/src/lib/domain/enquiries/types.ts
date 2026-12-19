export const enquiryChannels = [
  "phone",
  "missed_call",
  "whatsapp",
  "sms",
  "walk_in",
  "mobile_app",
  "agent",
] as const;
export type EnquiryChannel = (typeof enquiryChannels)[number];

export const enquiryStatuses = ["open", "qualified", "converted", "lost", "spam"] as const;
export type EnquiryStatus = (typeof enquiryStatuses)[number];

export type Enquiry = {
  id: string;
  organizationId: string;
  channel: EnquiryChannel;
  status: EnquiryStatus;
  customerId: string | null;
  phone: string | null;
  villageId: string | null;
  requestedService: string | null;
  preferredDate: string | null;
  notes: string | null;
  missedCallAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CommunicationRecord = {
  id: string;
  organizationId: string;
  enquiryId: string | null;
  bookingId: string | null;
  channel: EnquiryChannel;
  direction: "inbound" | "outbound";
  body: string | null;
  locale: string;
  deliveryStatus: string | null;
  createdAt: string;
};