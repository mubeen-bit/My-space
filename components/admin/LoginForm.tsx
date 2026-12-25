"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/admin/actions";
import styles from "./admin.module.css";

/** With `next` it goes to that page afterwards, without it calls `onSignedIn` and stays. */
export default function LoginForm({ next, onSignedIn }: { next?: string; onSignedIn?: () => void }) {
  const [state, action, pending] = useActionState(
    async (previous: SignInState, form: FormData) => {
      const result = await signIn(previous, form);
      if (!result.error) onSignedIn?.();
      return result;
    },
    {},
  );
  return (
    <form action={action} className={styles.form}>
      {next && <input type="hidden" name="next" value={next} />}
      <label className={styles.field}>
        Email
        <input name="email" type="email" autoComplete="username" required defaultValue={state.email} />
      </label>
      <label className={styles.field}>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`btn ${styles.start}`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
