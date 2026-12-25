"use server";

import { redirect } from "next/navigation";
import { isConfigured, publicClient, serverClient } from "@/lib/supabase";

export type SignInState = { error?: string; email?: string };

const DOWN = "Could not reach the sign-in service. Try again in a moment.";

/** Redirects to the form's `next`; without one it answers {} so the caller can stay put. */
export async function signIn(_previous: SignInState, form: FormData): Promise<SignInState> {
  const email = form.get("email");
  const password = form.get("password");
  const next = form.get("next");
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return { error: "Enter your email and password." };
  }
  if (!isConfigured) return { error: "The database is not configured yet.", email };

  // A client without cookies first: only an admin ever gets a session cookie.
  const visitor = publicClient();
  try {
    const { data, error } = await visitor.auth.signInWithPassword({ email, password });
    if (error) {
      const refused = error.status && error.status >= 400 && error.status < 500;
      if (!refused) console.error(error);
      return { error: refused ? `${error.message}.` : DOWN, email };
    }
    const { data: isAdmin } = await visitor.rpc("is_admin").throwOnError();
    if (isAdmin !== true) {
      await visitor.auth.signOut({ scope: "local" });
      return { error: "This account cannot open the admin pages.", email };
    }
    const saved = await (await serverClient()).auth.setSession(data.session);
    if (saved.error) throw saved.error;
  } catch (error) {
    console.error(error);
    return { error: DOWN, email };
  }

  if (typeof next !== "string") return {};
  // Only our own pages, so a crafted link cannot send the owner to another site.
  redirect(/^\/admin(\/|$)/.test(next) ? next : "/admin");
}

export async function signOut() {
  // "local" ends this browser's session only, even when Supabase cannot be reached.
  await (await serverClient()).auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
