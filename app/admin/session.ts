import { redirect } from "next/navigation";
import { connection } from "next/server";
import { HttpError, requireAdmin } from "@/lib/api";

/**
 * Every admin page starts with this. Returns a client acting as the signed-in admin, or
 * sends the visitor to the login page. `path` is where to return to after signing in.
 */
export async function adminClient(path: string) {
  await connection(); // a prefetch stops here instead of asking Supabase and giving up halfway
  try {
    // The API's own check, so both agree on who is an admin. The header answers its
    // cross-site test, which is about writes: opening a page changes nothing.
    return await requireAdmin(
      new Request("http://localhost", { headers: { "sec-fetch-site": "same-origin" } }),
    );
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      redirect(`/admin/login?next=${encodeURIComponent(path)}`);
    }
    if (error instanceof HttpError && error.status === 403) redirect("/admin/login?refused=1");
    throw error;
  }
}
