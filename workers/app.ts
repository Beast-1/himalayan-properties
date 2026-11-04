import { createRequestHandler, RouterContextProvider } from "react-router";
import { siteConfig } from "~/config";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { isWorkersDev } from "~/lib/seo";

const CANONICAL_HOST = new URL(siteConfig.url).hostname;

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

// Applied to every response the Worker renders (pages, admin, /media). No CSP on
// purpose: pages embed Google Maps and React Router hydrates from an inline script.
const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=15552000",
};

export default {
  async fetch(request, env, ctx) {
    const { hostname, origin, pathname, search } = new URL(request.url);

    // One address per page: www and the old workers.dev address send visitors (and Google) to the
    // real domain, and "/contact/" goes to "/contact". Only reads are redirected, so a form posted
    // from an old page still goes through.
    const readOnly = request.method === "GET" || request.method === "HEAD";
    const otherHost = hostname === `www.${CANONICAL_HOST}` || isWorkersDev(hostname);
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
    if (readOnly && (otherHost || path !== pathname)) {
      return Response.redirect(`${otherHost ? siteConfig.url : origin}${path}${search}`, 301);
    }

    const context = new RouterContextProvider();
    context.set(cloudflareContext, { env, ctx });
    const response = await requestHandler(request, context);

    // Responses can be immutable (redirects, fetched bodies), so copy before adding headers.
    const secured = new Response(response.body, response);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      if (!secured.headers.has(name)) secured.headers.set(name, value);
    }

    // Keep the admin out of search results; everything else is indexed normally.
    if (pathname.startsWith("/admin")) {
      secured.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    return secured;
  },
} satisfies ExportedHandler<Env>;
