import { redirect } from "react-router";
import { PropertyForm } from "~/components/admin/PropertyForm";
import { adminDisplayName } from "~/lib/admins";
import { requireAdmin } from "~/lib/auth";
import { createPropertyInD1, type PropertyInput } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { listingApprovalAlert, notifyAdmins } from "~/lib/notify";
import type { Route } from "./+types/admin.properties.new";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const admin = await requireAdmin(request, env);
  return { needsApproval: admin.role !== "admin" };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const admin = await requireAdmin(request, env);
  const body = (await request.json()) as Omit<PropertyInput, "id">;

  const input: PropertyInput = { ...body, id: crypto.randomUUID() };
  // The level comes from the signed-in account, never from the form, so an assistant can't skip approval.
  if (admin.role === "admin") {
    await createPropertyInD1(env.DB, input);
  } else {
    await createPropertyInD1(env.DB, input, { pendingBy: admin.id });
    notifyAdmins(env, ctx, listingApprovalAlert(input.title, adminDisplayName(admin), input.id, new URL(request.url).origin));
  }

  return redirect("/admin/properties");
}

export default function NewProperty({ loaderData }: Route.ComponentProps) {
  const { needsApproval } = loaderData;
  return (
    <div>
      <h1 className="font-display text-2xl text-navy-950">Add Property</h1>
      {needsApproval && (
        <p className="mt-3 max-w-2xl rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          A main admin has to approve this listing before it appears on the website. It is saved as soon as you submit it,
          and they are told.
        </p>
      )}
      <div className="mt-8">
        <PropertyForm
          action="/admin/properties/new"
          submitLabel={needsApproval ? "Submit for approval" : "Create Property"}
        />
      </div>
    </div>
  );
}
