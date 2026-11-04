import { Form, redirect } from "react-router";
import { PropertyForm } from "~/components/admin/PropertyForm";
import { requireAdmin } from "~/lib/auth";
import { deleteProperty, getPropertyByIdFromD1, updateProperty, type PropertyInput } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/admin.properties.$id";

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const property = await getPropertyByIdFromD1(env.DB, params.id);
  if (!property) {
    throw new Response("Property not found", { status: 404 });
  }
  return { property };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await request.json()) as Omit<PropertyInput, "id">;
    await updateProperty(env, params.id, { ...body, id: params.id });
    return redirect("/admin/properties");
  }

  await deleteProperty(env, params.id);
  return redirect("/admin/properties");
}

export default function EditProperty({ loaderData }: Route.ComponentProps) {
  const { property } = loaderData;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-navy-950">Edit Property</h1>
        <Form
          method="post"
          onSubmit={(e) => {
            if (!confirm(`Delete "${property.title}" and its photos? This cannot be undone.`)) e.preventDefault();
          }}
        >
          <button type="submit" className="text-sm text-red-600 hover:text-red-700">
            Delete Property
          </button>
        </Form>
      </div>
      <div className="mt-8">
        <PropertyForm initialValue={property} action={`/admin/properties/${property.id}`} submitLabel="Save Changes" />
      </div>
    </div>
  );
}
