import type { ElementType, ReactNode } from "react";
import { cn } from "~/lib/utils";

interface ContainerProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}

export function Container({ children, className, as: Tag = "div" }: ContainerProps) {
  return (
    <Tag className={cn("mx-auto w-full max-w-7xl px-6 lg:px-10", className)}>{children}</Tag>
  );
}
