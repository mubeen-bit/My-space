import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/Editor";
import Loading from "@/components/admin/Loading";
import { adminClient } from "../session";

export const metadata: Metadata = { title: "New post" };

export default function NewPostPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewPost />
    </Suspense>
  );
}

async function NewPost() {
  await adminClient("/admin/new");
  return <Editor />;
}
