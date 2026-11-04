import { Form } from "react-router";
import { requireAdmin } from "~/lib/auth";
import { listEnquiries, updateEnquiryStatus } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { Badge } from "~/components/ui/Badge";
import type { Route } from "./+types/admin.enquiries";

const statusTone = { new: "info", read: "success", archived: "neutral" } as const;

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  return { enquiries: await listEnquiries(env.DB) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const form = await request.formData();
  const id = String(form.get("id"));
  const status = String(form.get("status")) as "new" | "read" | "archived";
  await updateEnquiryStatus(env.DB, id, status);
  return null;
}

export default function AdminEnquiries({ loaderData }: Route.ComponentProps) {
  const { enquiries } = loaderData;

  return (
    <div>
      <h1 className="font-display text-2xl text-navy-950">Contact Enquiries ({enquiries.length})</h1>

      <div className="mt-8 space-y-4">
        {enquiries.map((m) => (
          <div key={m.id} className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-display text-lg text-navy-950">{m.name}</p>
                <p className="text-sm text-ink-500">
                  {m.phone}
                  {m.email && ` · ${m.email}`}
                </p>
              </div>
              <Form method="post" className="flex items-center gap-3">
                <Badge tone={statusTone[m.status]}>{m.status}</Badge>
                <input type="hidden" name="id" value={m.id} />
                <select
                  name="status"
                  defaultValue={m.status}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  className="rounded-lg border border-mist-200 px-3 py-2.5 text-xs text-navy-950 lg:py-1.5"
                >
                  <option value="new">New</option>
                  <option value="read">Read</option>
                  <option value="archived">Archived</option>
                </select>
              </Form>
            </div>
            <p className="mt-3 text-sm text-ink-700">{m.message}</p>
            <p className="mt-3 text-xs text-ink-500">{m.createdAt}</p>
          </div>
        ))}
        {enquiries.length === 0 && (
          <p className="rounded-2xl bg-white p-10 text-center text-ink-500 shadow-card ring-1 ring-navy-950/[0.04]">
            No enquiries yet.
          </p>
        )}
      </div>
    </div>
  );
}
