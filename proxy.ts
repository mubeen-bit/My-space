import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * Refreshes the session cookies, because pages cannot write cookies while they render, and
 * sends signed-out visitors to the login page. The admin check itself is in app/admin/session.ts.
 */
export async function proxy(request: NextRequest) {
  let pathname: string;
  try {
    pathname = decodeURIComponent(request.nextUrl.pathname);
  } catch {
    // A broken escape such as %ff, which Next would answer with a bare 500.
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found." }, { status: 404 });
    }
    return NextResponse.rewrite(new URL("/not-found", request.url)); // no such page
  }

  let response = NextResponse.next({ request });
  if (!/^\/admin(\/|$)/.test(pathname)) return response;
  if (!url || !key || request.nextUrl.pathname === "/admin/login") return response;

  const db = createServerClient(url, key, {
    cookieOptions: { httpOnly: true }, // as in lib/supabase.ts
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        // On the request for the page being rendered, on the response for the browser.
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data, error } = await db.auth.getClaims();

  // Same rule as requireAdmin: a failing auth server does not mean signed out.
  const down = error && (!error.status || error.status === 429 || error.status >= 500);
  // POST is the sign-in dialog in the editor.
  if (data || down || request.method === "POST") return response;
  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname);
  const redirect = NextResponse.redirect(login);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

// The API refreshes its own cookies, and public pages do not need this. The second pattern is
// any path with an escape in it, to catch the broken ones.
export const config = { matcher: ["/admin/:path*", "/(.*%.*)"] };
