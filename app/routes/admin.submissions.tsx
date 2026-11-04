import { Form } from "react-router";
import { requireAdmin } from "~/lib/auth";
import { listSubmissions, updateSubmissionStatus } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { Badge } from "~/components/ui/Badge";
import type { Route } from "./+types/admin.submissions";

const statusTone = { new: "info", reviewed: "success", archived: "neutral" } as const;

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  return { submissions: await listSubmissions(env.DB) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const form = await request.formData();
  const id = String(form.get("id"));
  const status = String(form.get("status")) as "new" | "reviewed" | "archived";
  await updateSubmissionStatus(env.DB, id, status);
  return null;
}

export default function AdminSubmissions({ loaderData }: Route.ComponentProps) {
  const { submissions } = loaderData;

  return (
    <div>
      <h1 className="font-display text-2xl text-navy-950">List Property Submissions ({submissions.length})</h1>

      <div className="mt-8 space-y-4">
        {submissions.map((s) => (
          <div key={s.id} className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-display text-lg text-navy-950">{s.title}</p>
                <p className="text-sm text-ink-500">
                  {s.listingType} · {s.location} · ₹{s.price.toLocaleString("en-IN")} · {s.area}
                </p>
              </div>
              <Form method="post" className="flex items-center gap-3">
                <Badge tone={statusTone[s.status]}>{s.status}</Badge>
                <input type="hidden" name="id" value={s.id} />
                <select
                  name="status"
                  defaultValue={s.status}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  className="rounded-lg border border-mist-200 px-3 py-2.5 text-xs text-navy-950 lg:py-1.5"
                >
                  <option value="new">New</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="archived">Archived</option>
                </select>
              </Form>
            </div>
            <p className="mt-3 text-sm text-ink-700">{s.description}</p>
            {/* Only our own /media/ paths: older rows were stored unvalidated */}
            {s.imageKeys.some((k) => k.startsWith("/media/")) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {s.imageKeys
                  .filter((k) => k.startsWith("/media/"))
                  .map((k) => (
                    <a key={k} href={k} target="_blank" rel="noreferrer" className="block">
                      {/\.(mp4|webm|mov)$/.test(k) ? (
                        <span className="flex h-20 w-20 items-center justify-center rounded-lg bg-mist-100 text-xs text-ink-500">
                          Video
                        </span>
                      ) : (
                        <img
                          src={k}
                          alt="Photo submitted with this listing"
                          loading="lazy"
                          className="h-20 w-20 rounded-lg object-cover ring-1 ring-navy-950/[0.06]"
                        />
                      )}
                    </a>
                  ))}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-500">
              <span>{s.name}</span>
              <span>{s.phone}</span>
              <span>WhatsApp: {s.whatsapp}</span>
              {s.email && <span>{s.email}</span>}
              <span>{s.createdAt}</span>
            </div>
            {s.additionalDetails && <p className="mt-2 text-xs text-ink-500">{s.additionalDetails}</p>}
          </div>
        ))}
        {submissions.length === 0 && (
          <p className="rounded-2xl bg-white p-10 text-center text-ink-500 shadow-card ring-1 ring-navy-950/[0.04]">
            No submissions yet.
          </p>
        )}
      </div>
    </div>
  );
}
