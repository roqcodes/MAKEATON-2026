"use server";

import { revalidatePath } from "next/cache";

import {
  addCommunicationRecord,
  convertToServiceRequest,
  createEnquiry,
  getEnquiryById,
  listCommunicationRecords,
  listEnquiries,
  type AddCommunicationInput,
  type ConvertToServiceRequestInput,
  type CreateEnquiryInput,
} from "@/lib/services/enquiries";
import { listCustomers, listFields, listVillages } from "@/lib/services/customers";
import { listCatalogItems } from "@/lib/services/catalogue";

export async function fetchEnquiriesAction() {
  const [enquiries, customers, villages, catalog] = await Promise.all([
    listEnquiries(),
    listCustomers(),
    listVillages(),
    listCatalogItems(true),
  ]);
  return { enquiries, customers, villages, catalog };
}

export async function fetchEnquiryDetailAction(enquiryId: string) {
  const enquiry = await getEnquiryById(enquiryId);
  const communications = enquiry ? await listCommunicationRecords(enquiryId) : [];
  const [customers, villages, catalog, fields] = await Promise.all([
    listCustomers(),
    listVillages(),
    listCatalogItems(true),
    enquiry?.customerId ? listFields({ customerId: enquiry.customerId }) : Promise.resolve([]),
  ]);
  return { enquiry, communications, customers, villages, catalog, fields };
}

export async function createEnquiryAction(input: CreateEnquiryInput) {
  const result = await createEnquiry(input);
  if (result.ok) revalidatePath("/enquiries");
  return result;
}

export async function addCommunicationAction(input: AddCommunicationInput) {
  const result = await addCommunicationRecord(input);
  if (result.ok) revalidatePath("/enquiries");
  return result;
}

export async function convertEnquiryAction(input: ConvertToServiceRequestInput) {
  const result = await convertToServiceRequest(input);
  if (result.ok) {
    revalidatePath("/enquiries");
    revalidatePath("/bookings");
  }
  return result;
}