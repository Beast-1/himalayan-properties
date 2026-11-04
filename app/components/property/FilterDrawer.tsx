import { useEffect } from "react";
import { PropertyFilters } from "./PropertyFilters";
import { cn } from "~/lib/utils";
import type { PropertyFilterState } from "~/data/types";

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  filters: PropertyFilterState;
  onChange: (patch: Partial<PropertyFilterState>) => void;
  onClear: () => void;
  resultCount: number;
}

export function FilterDrawer({ open, onClose, filters, onChange, onClear, resultCount }: FilterDrawerProps) {
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <div className={cn("fixed inset-0 z-50 lg:hidden", !open && "pointer-events-none")}>
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-navy-950/50 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0"
        )}
      />
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-mist-50 p-6 shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-y-0" : "translate-y-full"
        )}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-mist-200" />
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-xl text-navy-950">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl text-navy-950 shadow-soft"
            aria-label="Close filters"
          >
            ×
          </button>
        </div>

        <PropertyFilters filters={filters} onChange={onChange} onClear={onClear} />

        <button
          type="button"
          onClick={onClose}
          className="mt-8 w-full rounded-lg bg-ice-500 py-3.5 text-sm font-medium text-white"
        >
          Show {resultCount} {resultCount === 1 ? "Property" : "Properties"}
        </button>
      </div>
    </div>
  );
}
