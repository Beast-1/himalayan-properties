import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";
import { whyUsPath } from "./config";

export default [
  layout("routes/public-layout.tsx", [
    index("routes/home.tsx"),
    route("properties", "routes/properties.tsx"),
    route("properties/:slug", "routes/property-detail.tsx"),
    route("find-your-plot", "routes/find-your-plot.tsx"),
    route("areas/:slug", "routes/area.tsx"),
    route("land-price-in-kalimpong", "routes/land-prices.tsx"),
    route("decimal-to-sq-ft", "routes/land-converter.tsx"),
    route("second-homes", "routes/second-homes.tsx"),
    route("build-your-home", "routes/build-your-home.tsx"),
    route(whyUsPath.slice(1), "routes/why-us.tsx"),
    route("client-stories", "routes/client-stories.tsx"),
    route("journal", "routes/journal.tsx"),
    route("list-property", "routes/list-property.tsx"),
    route("about", "routes/about.tsx"),
    route("contact", "routes/contact.tsx"),
    route("privacy", "routes/privacy.tsx"),
    route("terms", "routes/terms.tsx"),
  ]),

  route("sitemap.xml", "routes/sitemap[.]xml.tsx"),
  route("robots.txt", "routes/robots[.]txt.tsx"),
  route("api/public-media", "routes/api.public-media.tsx"),
  route("api/hello", "routes/api.hello.tsx"),
  route("api/telegram", "routes/api.telegram.tsx"),
  route("media/:name", "routes/media.$name.tsx"),

  route("admin/login", "routes/admin.login.tsx"),
  route("admin/logout", "routes/admin.logout.tsx"),
  route("admin/set-password/:token", "routes/admin.set-password.tsx"),
  route("admin", "routes/admin.tsx", [
    index("routes/admin._index.tsx"),
    route("properties", "routes/admin.properties.tsx"),
    route("properties/new", "routes/admin.properties.new.tsx"),
    route("properties/:id", "routes/admin.properties.$id.tsx"),
    route("submissions", "routes/admin.submissions.tsx"),
    route("enquiries", "routes/admin.enquiries.tsx"),
    route("team", "routes/admin.team.tsx"),
    route("settings", "routes/admin.settings.tsx"),
    route("api/media", "routes/admin.api.media.tsx"),
    route("api/ping", "routes/admin.api.ping.tsx"),
  ]),
] satisfies RouteConfig;
