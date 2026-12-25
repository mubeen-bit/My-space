import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Editor from "@/components/admin/Editor";
import Loading from "@/components/admin/Loading";
import { getPostById } from "@/lib/posts";
import { isUuid } from "@/lib/schema";
import { adminClient } from "../../session";

export const metadata: Metadata = { title: "Edit post" };

export default function EditPostPage({ params }: PageProps<"/admin/edit/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <EditPost params={params} />
    </Suspense>
  );
}

async function EditPost({ params }: Pick<PageProps<"/admin/edit/[id]">, "params">) {
  const { id } = await params;
  const db = await adminClient(`/admin/edit/${id}`);
  const post = isUuid(id) ? await getPostById(db, id) : null;
  if (!post) notFound();
  return <Editor post={post} />;
}
