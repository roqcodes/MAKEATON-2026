export type BookingConfirmationInput = {
  farmerName: string;
  serviceName: string;
  villageName: string;
  acres: number;
  preferredDate: string;
  bookingNo: string;
  yardPhone: string;
};

const TEMPLATE_LINES = {
  greeting: "नमस्ते {{farmerName}} जी,",
  body: "धर्ती एग्री रेंटल्स की तरफ से पुष्टि: {{serviceName}} — {{acres}} एकड़, गाँव {{villageName}}, तारीख {{preferredDate}}.",
  reference: "बुकिंग नंबर: {{bookingNo}}।",
  contact: "किसी भी बदलाव के लिए कॉल करें: {{yardPhone}}।",
  thanks: "धन्यवाद!",
} as const;

function interpolate(template: string, input: BookingConfirmationInput): string {
  return template
    .replaceAll("{{farmerName}}", input.farmerName)
    .replaceAll("{{serviceName}}", input.serviceName)
    .replaceAll("{{villageName}}", input.villageName)
    .replaceAll("{{acres}}", input.acres.toFixed(2))
    .replaceAll("{{preferredDate}}", input.preferredDate)
    .replaceAll("{{bookingNo}}", input.bookingNo)
    .replaceAll("{{yardPhone}}", input.yardPhone);
}

export function buildHindiBookingConfirmation(input: BookingConfirmationInput): string {
  return [
    interpolate(TEMPLATE_LINES.greeting, input),
    interpolate(TEMPLATE_LINES.body, input),
    interpolate(TEMPLATE_LINES.reference, input),
    interpolate(TEMPLATE_LINES.contact, input),
    TEMPLATE_LINES.thanks,
  ].join("\n");
}

export function previewHindiBookingConfirmation(input: Partial<BookingConfirmationInput>): string {
  const sample: BookingConfirmationInput = {
    farmerName: input.farmerName ?? "राजेश पाटीदार",
    serviceName: input.serviceName ?? "ट्रैक्टर + रोटावेटर",
    villageName: input.villageName ?? "बिलावली",
    acres: input.acres ?? 7.5,
    preferredDate: input.preferredDate ?? "२१ दिसंबर २०२६",
    bookingNo: input.bookingNo ?? "DH-2026-0042",
    yardPhone: input.yardPhone ?? "9826010000",
  };
  return buildHindiBookingConfirmation(sample);
}

export const hindiTemplateStrings = TEMPLATE_LINES;