"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { ProjectCard, TileCard } from "@/components/portfolio/cards";
import type { FieldErrors } from "@/lib/schema";
import type { Post, Tag } from "@/lib/types";
import AdminHeader from "./AdminHeader";
import styles from "./admin.module.css";
import LoginForm from "./LoginForm";
import { request } from "./request";
import { TAGS } from "./tags";

/** What the inputs hold: `tech` stays the typed text, and an empty date means today. */
type Form = Omit<Post, "id" | "slug" | "status" | "tech"> & { tech: string };
type TextField = Exclude<keyof Form, "tags" | "image">;

const EMPTY: Form = {
  title: "",
  tags: [],
  summary: "",
  label: "",
  tech: "",
  eventDate: "",
  body: "",
  image: null,
};

const toForm = ({ title, tags, summary, label, tech, eventDate, body, image }: Post): Form => ({
  title, tags, summary, label, tech: tech.join(", "), eventDate, body, image,
});

const splitTech = (text: string) => text.split(",").map((item) => item.trim()).filter(Boolean);

/** The writer's own date, which the server cannot know. */
const today = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/**
 * Next keeps left pages alive, text included. The key makes a link to the editor open it
 * fresh, while the browser's Back button still brings back what was typed.
 */
export default function Editor({ post }: { post?: Post }) {
  const { bfcacheId } = useRouter();
  return <PostForm key={bfcacheId} post={post} />;
}

function PostForm({ post }: { post?: Post }) {
  const router = useRouter();
  const uid = useId();
  const [form, setForm] = useState(post ? toForm(post) : EMPTY);
  const [saved, setSaved] = useState(form);
  const [status, setStatus] = useState(post?.status);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fields = useRef<HTMLFieldSetElement>(null);
  const signIn = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Next hides a left page instead of removing it; an open dialog would come back with it.
  useLayoutEffect(() => {
    const dialog = signIn.current;
    return () => dialog?.close();
  }, []);

  function set<K extends keyof Form>(name: K, value: Form[K]) {
    setForm((old) => ({ ...old, [name]: value }));
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([field]) => field !== name)));
    setNotice("");
  }

  function fail(result: { status: number; error: string; fields: FieldErrors }) {
    // Rendered at once, because the first field with a problem gets the focus below.
    flushSync(() => {
      setBusy(false);
      setErrors(result.fields);
    });
    fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    if (result.status === 401) {
      setNotice("Your session has ended. Nothing you typed is lost: sign in, then save again.");
      signIn.current?.showModal();
    } else {
      setNotice(`Not saved. ${result.error}`);
    }
  }

  async function save(next: Post["status"]) {
    const sent = { ...form, eventDate: form.eventDate || today() };
    setBusy(true);
    setNotice("");
    const result = await request<{ post: Post }>(post ? `/api/posts/${post.id}` : "/api/posts", {
      method: post ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...sent, tech: splitTech(sent.tech), status: next }),
    });
    if (!result.ok) return fail(result);
    setErrors({});
    setForm(sent);
    setSaved(sent);
    setStatus(next);
    if (post) {
      setBusy(false);
      setNotice(next === "published" ? "Saved. The site is up to date." : "Saved as a draft.");
    } else {
      // Stays busy, so nothing can be typed into the form that is about to go away.
      router.replace(`/admin/edit/${result.data.post.id}`);
    }
    // Pages this browser already loaded would otherwise show the old posts for a while.
    router.refresh();
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again has to count as a change
    if (!file) return;
    const body = new FormData();
    body.set("file", file);
    setUploading(true);
    const result = await request<{ url: string }>("/api/uploads", { method: "POST", body });
    setUploading(false);
    if (result.ok) set("image", result.data.url);
    else if (result.status === 401) fail(result);
    else setErrors((old) => ({ ...old, image: result.error }));
  }

  const toggle = (tag: Tag) =>
    set("tags", form.tags.includes(tag) ? form.tags.filter((t) => t !== tag) : [...form.tags, tag]);

  const describe = (name: keyof Form) => ({
    "aria-invalid": name in errors || undefined,
    "aria-describedby": name in errors ? `${uid}-${name}` : undefined,
  });

  const bind = (name: TextField) => ({
    ...describe(name),
    value: form[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(name, event.target.value),
  });

  const problem = (name: keyof Form) =>
    name in errors && (
      <p id={`${uid}-${name}`} className={styles.error}>
        {errors[name]}
      </p>
    );

  const text = (name: TextField, label: string, input: ReactNode) => (
    <div>
      <label className={styles.field}>
        {label}
        {input}
      </label>
      {problem(name)}
    </div>
  );

  const places = form.tags.flatMap((tag) => TAGS[tag].places);
  places.push(form.body.trim() ? "Blog" : "Blog, once the post has text");

  const preview: Post = {
    ...form,
    id: "preview",
    slug: "",
    title: form.title || "Your title",
    summary: form.summary || "Your one-line summary",
    tech: splitTech(form.tech),
    eventDate: form.eventDate || today(),
    status: "draft",
  };
  const asTile = form.tags.includes("learning") || form.tags.includes("achievement");
  const asProject = !asTile || form.tags.includes("work") || form.tags.includes("personal");
  const published = status === "published";

  return (
    <>
      <AdminHeader>
        <Link
          href="/admin"
          className={styles.plain}
          onNavigate={(event) => {
            if (dirty && !confirm("Leave without saving? Your changes will be lost.")) {
              event.preventDefault();
            }
          }}
        >
          Close
        </Link>
      </AdminHeader>

      <main className={`sec ${styles.main} ${styles.columns}`}>
        <form
          className={`glass card40 ${styles.editor}`}
          onSubmit={(event) => event.preventDefault()} // Enter in a field must not publish
        >
          <h1 className={styles.title}>{post ? "Edit post" : "New post"}</h1>
          {post && (
            <p>
              {published ? "Published." : "Draft. Only you can see it."}{" "}
              {published && saved.body.trim() && <Link href={`/blog/${post.slug}`}>View the post</Link>}
            </p>
          )}

          <fieldset ref={fields} disabled={busy} className={styles.form}>
            {text("title", "Title", <input type="text" placeholder="What did you build or learn?" {...bind("title")} />)}

            <div className={styles.field}>
              <span id={`${uid}-tags-label`}>Tags: decide where it shows up</span>
              <div role="group" aria-labelledby={`${uid}-tags-label`} className={styles.tags}>
                {(Object.keys(TAGS) as Tag[]).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={form.tags.includes(tag)}
                    onClick={() => toggle(tag)}
                    className={styles.tag}
                  >
                    {TAGS[tag].label}
                  </button>
                ))}
              </div>
              <div className={styles.hint} aria-live="polite">
                Will appear in:
                <ul>
                  {places.map((place) => (
                    <li key={place}>{place}</li>
                  ))}
                </ul>
              </div>
              {problem("tags")}
            </div>

            {text("summary", "One-line summary (shown on the card)", <input type="text" placeholder="The result, in one line" {...bind("summary")} />)}
            {text("label", "Label (author, company or college)", <input type="text" {...bind("label")} />)}
            {text("tech", "Tech or keywords (comma separated)", <input type="text" placeholder="Python, LangChain, AWS" {...bind("tech")} />)}
            {text("eventDate", "Date it happened (empty means today)", <input type="date" {...bind("eventDate")} />)}
            {text("body", "The post (Markdown)", <textarea rows={12} placeholder="Write the story: the problem, what you did, the result." {...bind("body")} />)}

            <div className={styles.field}>
              <span id={`${uid}-image-label`}>Picture (optional)</span>
              {form.image && (
                <div className={styles.picture}>
                  <Image src={form.image} alt="The chosen picture" fill sizes="(max-width: 640px) 100vw, 640px" />
                </div>
              )}
              {/* The input covers the box, so the browser itself handles a dropped file. */}
              <div className={`ph ${styles.drop}`}>
                <span>
                  {uploading
                    ? "Uploading…"
                    : form.image
                      ? "Drop or choose another image to replace it"
                      : "Drop an image here or click to choose, up to 5 MB"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  aria-labelledby={`${uid}-image-label`}
                  disabled={uploading}
                  onChange={upload}
                  {...describe("image")}
                />
              </div>
              {problem("image")}
              {form.image && (
                <button type="button" className={`glass ${styles.small}`} onClick={() => set("image", null)}>
                  Remove picture
                </button>
              )}
            </div>

            <div className={styles.actions}>
              <button type="button" className="btn" disabled={uploading} onClick={() => save("published")}>
                {published ? "Save changes" : "Publish"}
              </button>
              <button type="button" className={`glass ${styles.second}`} disabled={uploading} onClick={() => save("draft")}>
                {published ? "Unpublish" : "Save draft"}
              </button>
            </div>
          </fieldset>
          <p role="status" className={styles.notice}>
            {busy ? "Saving…" : notice}
          </p>
        </form>

        <aside className={styles.preview}>
          <p className="kick">HOW THE CARD WILL LOOK</p>
          {/* The site's own cards. Inert, because their links lead nowhere yet. */}
          <div inert className={styles.cards}>
            {asProject && <ProjectCard post={preview} index={0} />}
            {asTile && <TileCard post={preview} index={0} placeholder="No picture yet" />}
          </div>
          <p className="note">
            The card is built from the post. Change the tags and it moves to other sections.
          </p>
        </aside>
      </main>

      {/* Outside the form above: forms cannot be nested. */}
      <dialog ref={signIn} aria-labelledby={`${uid}-sign-in`} className={styles.dialog}>
        <h2 id={`${uid}-sign-in`}>Sign in again</h2>
        <p>Your session has ended. Your text is still here.</p>
        <LoginForm
          onSignedIn={() => {
            signIn.current?.close();
            setNotice("You are signed in again. Nothing was saved yet, so press the button once more.");
          }}
        />
        <button type="button" className={styles.plain} onClick={() => signIn.current?.close()}>
          Not now
        </button>
      </dialog>
    </>
  );
}
