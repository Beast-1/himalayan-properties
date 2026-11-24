import { Link } from "react-router";
import { requireAdmin } from "~/lib/auth";
import { countPendingReviews } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { EnquiriesIcon, PlusIcon, PropertiesIcon, SubmissionsIcon } from "~/components/admin/icons";
import type { Route } from "./+types/admin._index";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const admin = await requireAdmin(request, env);
  const [properties, submissions, enquiries, pending] = await Promise.all([
    env.DB.prepare("SELECT count(*) as n FROM properties").first<{ n: number }>(),
    env.DB.prepare("SELECT count(*) as n FROM list_property_submissions WHERE status = 'new'").first<{ n: number }>(),
    env.DB.prepare("SELECT count(*) as n FROM contact_messages WHERE status = 'new'").first<{ n: number }>(),
    countPendingReviews(env.DB),
  ]);

  return {
    isMainAdmin: admin.role === "admin",
    pendingListings: pending.listings,
    pendingDeletions: pending.deletions,
    propertyCount: properties?.n ?? 0,
    newSubmissions: submissions?.n ?? 0,
    newEnquiries: enquiries?.n ?? 0,
  };
}

export default function AdminDashboard({ loaderData }: Route.ComponentProps) {
  const { propertyCount, newSubmissions, newEnquiries, isMainAdmin, pendingListings, pendingDeletions } = loaderData;
  const waiting = pendingListings + pendingDeletions;

  const cards = [
    { label: "Properties", value: propertyCount, to: "/admin/properties", action: "Manage listings", icon: PropertiesIcon },
    { label: "New Submissions", value: newSubmissions, to: "/admin/submissions", action: "Review", icon: SubmissionsIcon },
    { label: "New Enquiries", value: newEnquiries, to: "/admin/enquiries", action: "Review", icon: EnquiriesIcon },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl text-navy-950">Dashboard</h1>
      {isMainAdmin && waiting > 0 && (
        <Link
          to="/admin/properties"
          className="mt-6 block rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
        >
          {[
            pendingListings > 0 ? `${pendingListings} ${pendingListings === 1 ? "listing" : "listings"} to approve` : null,
            pendingDeletions > 0 ? `${pendingDeletions} ${pendingDeletions === 1 ? "deletion" : "deletions"} to decide` : null,
          ]
            .filter(Boolean)
            .join(" and ")}
          . Review →
        </Link>
      )}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] transition-all hover:-translate-y-0.5 hover:ring-ice-300"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ice-100 text-ice-600 transition-colors group-hover:bg-ice-500 group-hover:text-white">
              <card.icon className="h-5 w-5" />
            </div>
            <p className="mt-4 text-xs uppercase tracking-[0.14em] text-ink-500">{card.label}</p>
            <p className="mt-1 font-display text-4xl text-navy-950">{card.value}</p>
            <p className="mt-3 text-sm text-ice-600">{card.action} →</p>
          </Link>
        ))}
      </div>

      <div className="mt-10">
        <Link
          to="/admin/properties/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ice-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ice-600"
        >
          <PlusIcon className="h-4 w-4" />
          Add Property
        </Link>
      </div>
    </div>
  );
}
