import { useState } from "react";
import { cn } from "~/lib/utils";

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const [active, setActive] = useState(0);

  return (
    <div>
      {/* Wider and shorter on large screens, so the description starts above the fold. */}
      <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-navy-950 sm:aspect-[16/9] lg:aspect-[21/9]">
        <img
          key={images[active]}
          src={images[active]}
          alt={`${title} — photo ${active + 1} of ${images.length}`}
          className="h-full w-full object-cover"
          fetchPriority="high"
        />
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              className={cn(
                "h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 ring-offset-2 transition-all sm:h-20 sm:w-28",
                active === i ? "ring-ice-400" : "ring-transparent opacity-70 hover:opacity-100"
              )}
            >
              <img src={image} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
