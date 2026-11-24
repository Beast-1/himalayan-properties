import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { getDisplayStats } from "~/config";
import { useGoogleRating } from "~/lib/use-google-rating";
import { cn } from "~/lib/utils";

export function StatsBar() {
  const stats = getDisplayStats(useGoogleRating());
  return (
    // Phones: a black band with gold figures between the paper sections.
    <section className="bg-navy-950 py-12 sm:border-y sm:border-mist-200 sm:bg-mist-50 sm:py-14">
      <Container>
        <Reveal>
          {/* Phones: a 2 x 2 (or 3-across) block split by hairlines rather than one figure per row. */}
          <div
            className={cn(
              "grid gap-y-8 sm:gap-8",
              stats.length > 3 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3 sm:grid-cols-3",
              stats.length > 3 && "max-sm:[&>*:nth-child(even)]:border-l max-sm:[&>*:nth-child(even)]:border-white/15",
              stats.length <= 3 && "max-sm:[&>*+*]:border-l max-sm:[&>*+*]:border-white/15"
            )}
          >
            {stats.map((stat) => {
              const content = (
                <>
                  <p
                    className={cn(
                      "font-display text-brass-400 sm:text-5xl sm:text-navy-950",
                      stats.length > 3 ? "text-[2.125rem]" : "text-[1.75rem]"
                    )}
                  >
                    {stat.value}
                  </p>
                  <p className="mx-auto mt-1.5 max-w-[14ch] text-xs leading-snug text-white/75 sm:mx-0 sm:max-w-none sm:text-sm sm:text-ink-500">
                    {stat.label}
                  </p>
                </>
              );
              return stat.href ? (
                <a
                  key={stat.label}
                  href={stat.href}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center transition-opacity hover:opacity-80 sm:text-left"
                >
                  {content}
                </a>
              ) : (
                <div key={stat.label} className="text-center sm:text-left">
                  {content}
                </div>
              );
            })}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
