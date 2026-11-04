import { Link } from "react-router";
import { requireAdmin } from "~/lib/auth";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { EnquiriesIcon, PlusIcon, PropertiesIcon, SubmissionsIcon } from "~/components/admin/icons";
import type { Route } from "./+types/admin._index";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const [properties, submissions, enquiries] = await Promise.all([
    env.DB.prepare("SELECT count(*) as n FROM properties").first<{ n: number }>(),
    env.DB.prepare("SELECT count(*) as n FROM list_property_submissions WHERE status = 'new'").first<{ n: number }>(),
    env.DB.prepare("SELECT count(*) as n FROM contact_messages WHERE status = 'new'").first<{ n: number }>(),
  ]);

  return {
    propertyCount: properties?.n ?? 0,
    newSubmissions: submissions?.n ?? 0,
    newEnquiries: enquiries?.n ?? 0,
  };
}

export default function AdminDashboard({ loaderData }: Route.ComponentProps) {
  const { propertyCount, newSubmissions, newEnquiries } = loaderData;

  const cards = [
    { label: "Properties", value: propertyCount, to: "/admin/properties", action: "Manage listings", icon: PropertiesIcon },
    { label: "New Submissions", value: newSubmissions, to: "/admin/submissions", action: "Review", icon: SubmissionsIcon },
    { label: "New Enquiries", value: newEnquiries, to: "/admin/enquiries", action: "Review", icon: EnquiriesIcon },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl text-navy-950">Dashboard</h1>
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
