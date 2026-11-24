import { Form, redirect } from "react-router";
import { PropertyForm } from "~/components/admin/PropertyForm";
import { adminDisplayName } from "~/lib/admins";
import { requireAdmin, requireMainAdmin } from "~/lib/auth";
import {
  approveProperty,
  clearDeletionRequest,
  deleteProperty,
  getListingReview,
  getPropertyByIdFromD1,
  requestPropertyDeletion,
  updateProperty,
  type PropertyInput,
} from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { deletionRequestAlert, notifyAdmins } from "~/lib/notify";
import type { Route } from "./+types/admin.properties.$id";

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const admin = await requireAdmin(request, env);
  const [property, review] = await Promise.all([
    getPropertyByIdFromD1(env.DB, params.id),
    getListingReview(env.DB, params.id),
  ]);
  if (!property || !review) {
    throw new Response("Property not found", { status: 404 });
  }
  return { property, review, isMainAdmin: admin.role === "admin" };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const contentType = request.headers.get("content-type") ?? "";

  // Saving an edit: either level may do this. It never changes whether a listing is approved.
  if (contentType.includes("application/json")) {
    await requireAdmin(request, env);
    const body = (await request.json()) as Omit<PropertyInput, "id">;
    await updateProperty(env, params.id, { ...body, id: params.id });
    return redirect("/admin/properties");
  }

  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  // Only a main admin can put a listing on the website or remove one. Each of these checks again
  // on the server, so an assistant can't get past them by posting the form by hand.
  if (intent === "approve") {
    await requireMainAdmin(request, env);
    await approveProperty(env.DB, params.id);
    return redirect("/admin/properties");
  }

  if (intent === "delete") {
    await requireMainAdmin(request, env);
    await deleteProperty(env, params.id);
    return redirect("/admin/properties");
  }

  // An assistant asks; nothing is deleted until a main admin agrees.
  if (intent === "request-delete") {
    const admin = await requireAdmin(request, env);
    const property = await getPropertyByIdFromD1(env.DB, params.id);
    if (!property) throw new Response("Property not found", { status: 404 });
    if (await requestPropertyDeletion(env.DB, params.id, admin.id)) {
      notifyAdmins(env, ctx, deletionRequestAlert(property.title, adminDisplayName(admin), params.id, new URL(request.url).origin));
    }
    return redirect(`/admin/properties/${params.id}`);
  }

  // The person who asked can take it back; a main admin can decline it. Either way the listing stays.
  if (intent === "cancel-delete") {
    await requireAdmin(request, env);
    await clearDeletionRequest(env.DB, params.id);
    return redirect(`/admin/properties/${params.id}`);
  }

  throw new Response("Unknown action", { status: 400 });
}

const noticeClass = "mt-6 rounded-lg px-4 py-3 text-sm ring-1";
const buttonClass = "rounded-lg px-4 py-2 text-sm font-medium transition-colors";

export default function EditProperty({ loaderData }: Route.ComponentProps) {
  const { property, review, isMainAdmin } = loaderData;
  const pending = review.approval === "pending";
  const deleteAsked = review.deleteRequestedAt !== null;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-navy-950">Edit Property</h1>
        {isMainAdmin && !deleteAsked && (
          <Form
            method="post"
            onSubmit={(e) => {
              if (!confirm(`Delete "${property.title}" and its photos? This cannot be undone.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="intent" value="delete" />
            <button type="submit" className="text-sm text-red-600 hover:text-red-700">
              Delete Property
            </button>
          </Form>
        )}
        {!isMainAdmin && !deleteAsked && (
          <Form
            method="post"
            onSubmit={(e) => {
              if (!confirm(`Ask a main admin to delete "${property.title}"? It stays as it is until they agree.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="intent" value="request-delete" />
            <button type="submit" className="text-sm text-red-600 hover:text-red-700">
              Request deletion
            </button>
          </Form>
        )}
      </div>

      {pending && (
        <div className={`${noticeClass} bg-amber-50 text-amber-900 ring-amber-200`}>
          <p>
            <strong className="font-medium">Waiting for approval.</strong> This listing is not on the website yet
            {review.addedBy ? `. Added by ${review.addedBy}` : ""}.
            {!isMainAdmin && " A main admin has been told and will approve it."}
          </p>
          {isMainAdmin && (
            <Form method="post" className="mt-3">
              <input type="hidden" name="intent" value="approve" />
              <button type="submit" className={`${buttonClass} bg-ice-500 text-white hover:bg-ice-600`}>
                Approve and publish
              </button>
            </Form>
          )}
        </div>
      )}

      {deleteAsked && (
        <div className={`${noticeClass} bg-red-50 text-red-900 ring-red-200`}>
          <p>
            <strong className="font-medium">Deletion requested</strong>
            {review.deleteRequestedBy ? ` by ${review.deleteRequestedBy}` : ""}. The listing stays as it is until a main
            admin decides.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            {isMainAdmin && (
              <Form
                method="post"
                onSubmit={(e) => {
                  if (!confirm(`Delete "${property.title}" and its photos? This cannot be undone.`)) e.preventDefault();
                }}
              >
                <input type="hidden" name="intent" value="delete" />
                <button type="submit" className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}>
                  Approve and delete
                </button>
              </Form>
            )}
            <Form method="post">
              <input type="hidden" name="intent" value="cancel-delete" />
              <button type="submit" className={`${buttonClass} bg-white text-navy-950 ring-1 ring-navy-950/15 hover:bg-mist-50`}>
                {isMainAdmin ? "Keep the listing" : "Withdraw the request"}
              </button>
            </Form>
          </div>
        </div>
      )}

      <div className="mt-8">
        <PropertyForm initialValue={property} action={`/admin/properties/${property.id}`} submitLabel="Save Changes" />
      </div>
    </div>
  );
}
