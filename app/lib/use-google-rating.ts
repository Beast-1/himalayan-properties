import { useRouteLoaderData } from "react-router";
import type { GoogleRating } from "~/config";

/** The Google rating as edited in /admin/settings (null = hidden). Loaded once by
 * routes/public-layout.tsx, so it is available to every public page. */
export function useGoogleRating(): GoogleRating | null {
  const data = useRouteLoaderData("routes/public-layout") as
    | { googleRating: GoogleRating | null }
    | undefined;
  return data?.googleRating ?? null;
}
