import type { ReactNode } from "react";
import { useInView } from "~/lib/useInView";
import { cn } from "~/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "span";
}

/** Fades + lifts children into view once, on scroll — the site's single motion primitive. */
export function Reveal({ children, className, delay = 0, as = "div" }: RevealProps) {
  const { ref, isInView } = useInView<HTMLDivElement>();
  const Tag = as;

  return (
    <Tag
      ref={ref as never}
      className={cn("reveal", isInView && "is-visible", className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
