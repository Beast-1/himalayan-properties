import { redirect } from "react-router";
import { clearSessionCookieHeader } from "~/lib/session";

export async function action() {
  return redirect("/admin/login", { headers: { "Set-Cookie": clearSessionCookieHeader() } });
}
