import { Link } from "react-router";
import { requireAdmin } from "~/lib/auth";
import { getPropertiesFromD1 } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { Badge } from "~/components/ui/Badge";
import { CheckIcon, PlusIcon } from "~/components/admin/icons";
import type { Route } from "./+types/admin.properties";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const properties = await getPropertiesFromD1(env.DB);
  return { properties };
}

const statusTone = {
  "for-sale": "success",
  "under-offer": "warning",
  sold: "neutral",
} as const;

const statusLabel = {
  "for-sale": "For Sale",
  "under-offer": "Under Offer",
  sold: "Sold",
} as const;

export default function AdminProperties({ loaderData }: Route.ComponentProps) {
  const { properties } = loaderData;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-navy-950">Properties ({properties.length})</h1>
        <Link
          to="/admin/properties/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ice-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ice-600"
        >
          <PlusIcon className="h-4 w-4" />
          Add Property
        </Link>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-navy-950/[0.04]">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b border-mist-200 text-xs uppercase tracking-wide text-ink-500">
              <th className="px-5 py-3">Title</th>
              <th className="px-5 py-3">Tier</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Price</th>
              <th className="px-5 py-3">Featured</th>
              <th className="px-5 py-3">Updated</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {properties.map((p) => (
              <tr key={p.id} className="border-b border-mist-100 transition-colors last:border-0 hover:bg-mist-50/60">
                <td className="px-5 py-3 text-navy-950">{p.title}</td>
                <td className="px-5 py-3 capitalize text-ink-500">{p.tier.replace("-", " ")}</td>
                <td className="px-5 py-3">
                  <Badge tone={statusTone[p.status]}>{statusLabel[p.status]}</Badge>
                </td>
                <td className="px-5 py-3 text-ink-500">{p.priceLabel}</td>
                <td className="px-5 py-3">
                  {p.featured ? (
                    <CheckIcon className="h-4 w-4 text-ice-600" />
                  ) : (
                    <span className="text-ink-500">—</span>
                  )}
                </td>
                <td className="px-5 py-3 text-ink-500">{p.createdAt}</td>
                <td className="px-5 py-3 text-right">
                  <Link
                    to={`/admin/properties/${p.id}`}
                    className="-my-3 inline-flex min-h-11 items-center px-2 text-ice-600 hover:text-ice-500 lg:my-0 lg:min-h-0 lg:px-0"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {properties.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-ink-500">
                  No properties yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
