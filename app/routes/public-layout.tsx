import { Outlet } from "react-router";
import { Navbar } from "~/components/layout/Navbar";
import { Footer } from "~/components/layout/Footer";
import { getPublicGoogleRating } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/public-layout";

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  return { googleRating: await getPublicGoogleRating(env.DB) };
}

/** Wraps every public marketing/listing page with the site chrome — kept out
 * of /admin, which has its own minimal header (see routes/admin.tsx). */
export default function PublicLayout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
