import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

// Next inlines NEXT_PUBLIC_ values at build time, so changing them needs a rebuild.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const isConfigured = Boolean(url && key);

const stateless = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

/** Anonymous client without cookies, so it can run inside "use cache". */
export function publicClient() {
  return createClient(url, key, { auth: stateless });
}

/** Acts as the caller: the bearer token when given, otherwise the session cookies. */
export async function serverClient(token?: string) {
  if (token) {
    return createClient(url, key, {
      auth: stateless,
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
  }
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true }, // no page script needs the session
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => store.set(name, value, options)),
    },
  });
}
