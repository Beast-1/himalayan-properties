import { siteConfig } from "~/config";

// Built here rather than kept in public/ so the sitemap address follows the domain in app/business.ts.
// On the live domain Cloudflare adds its managed crawler rules above this text.
const body = `User-agent: *
Allow: /

Sitemap: ${siteConfig.url}/sitemap.xml
`;

export function loader() {
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
