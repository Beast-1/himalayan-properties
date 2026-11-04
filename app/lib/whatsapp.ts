import { siteConfig } from "~/config";
import type { Property } from "~/data/types";

/** Builds a wa.me link pre-filled with a formatted site-visit request for a property. */
export function buildSiteVisitLink(property: Property): string {
  const lines = [
    `Hi ${siteConfig.name}, I'd like to book a private site visit for:`,
    ``,
    `${property.title}`,
    `${property.location}, ${property.district}`,
    `${property.priceLabel}`,
    ``,
    `What dates are available?`,
  ];
  return buildWhatsAppLink(lines.join("\n"));
}

/** Builds a wa.me link pre-filled with a general enquiry message. */
export function buildGeneralEnquiryLink(message?: string): string {
  return buildWhatsAppLink(
    message ?? `Hi ${siteConfig.name}, I'd like to know more about building a second home in Kalimpong.`
  );
}

function buildWhatsAppLink(message: string): string {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
