import { redirect } from "react-router";
import { PropertyForm } from "~/components/admin/PropertyForm";
import { requireAdmin } from "~/lib/auth";
import { createPropertyInD1, type PropertyInput } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/admin.properties.new";

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const body = (await request.json()) as Omit<PropertyInput, "id">;

  const input: PropertyInput = { ...body, id: crypto.randomUUID() };
  await createPropertyInD1(env.DB, input);

  return redirect("/admin/properties");
}

export default function NewProperty() {
  return (
    <div>
      <h1 className="font-display text-2xl text-navy-950">Add Property</h1>
      <div className="mt-8">
        <PropertyForm action="/admin/properties/new" submitLabel="Create Property" />
      </div>
    </div>
  );
}
