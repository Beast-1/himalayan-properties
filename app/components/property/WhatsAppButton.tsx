import { buildSiteVisitLink } from "~/lib/whatsapp";
import { cn } from "~/lib/utils";
import type { Property } from "~/data/types";

interface WhatsAppButtonProps {
  property: Property;
  className?: string;
  full?: boolean;
  label?: string;
}

export function WhatsAppButton({ property, className, full, label = "Book a Private Site Visit" }: WhatsAppButtonProps) {
  return (
    <a
      href={buildSiteVisitLink(property)}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg bg-ice-500 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-ice-600",
        full && "w-full",
        className
      )}
    >
      <WhatsAppIcon className="h-4 w-4" />
      {label}
    </a>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.98.53 3.83 1.53 5.42L2 22l4.8-1.6a9.86 9.86 0 0 0 5.24 1.5h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.51 2 12.04 2zm0 18.06h-.01a8.14 8.14 0 0 1-4.15-1.14l-.3-.18-3.09 1.03 1.03-3.02-.19-.31a8.15 8.15 0 0 1-1.25-4.32c0-4.51 3.67-8.18 8.18-8.18 2.19 0 4.24.85 5.79 2.4a8.14 8.14 0 0 1 2.4 5.78c0 4.51-3.67 8.18-8.18 8.18-.01 0-.01 0 0 0z" />
    </svg>
  );
}
