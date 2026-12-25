import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/admin/LoginForm";
import styles from "@/components/admin/admin.module.css";
import Header from "@/components/Header";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <>
      <Header />
      <main className={`sec ${styles.narrow}`}>
        <div className={`glass card40 ${styles.stack}`}>
          <h1 className={styles.title}>Sign in</h1>
          <Suspense fallback={<p role="status">Loading…</p>}>
            <Form searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const { next, refused } = await searchParams;
  return (
    <>
      {refused && <p role="alert">This account cannot open the admin pages.</p>}
      <LoginForm next={typeof next === "string" ? next : "/admin"} />
    </>
  );
}
