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
  useSyncExternalStore,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import Markdown from "@/components/blog/Markdown";
import type { FieldErrors } from "@/lib/schema";
import type { Post, Tag } from "@/lib/types";
import AdminHeader from "./AdminHeader";
import styles from "./admin.module.css";
import Loading from "./Loading";
import LoginForm from "./LoginForm";
import PreviewCards from "./PreviewCards";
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

/** The fields that differ, so a save cannot undo what another tab changed in the others. */
const changes = (form: Form, saved: Form) =>
  Object.fromEntries(
    Object.entries(form).filter(
      ([name, value]) => JSON.stringify(value) !== JSON.stringify(saved[name as keyof Form]),
    ),
  ) as Partial<Form>;

/** The unsaved changes of this tab. They outlive a reload, unlike React state. */
const copy = {
  read(key: string): Partial<Form> {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? "{}");
    } catch {
      return {};
    }
  },
  write(key: string, unsaved: Partial<Form>) {
    try {
      if (Object.keys(unsaved).length > 0) sessionStorage.setItem(key, JSON.stringify(unsaved));
      else sessionStorage.removeItem(key);
    } catch {} // storage blocked or full: the text is still in the form
  },
};

/** Id of the post just created: its editor takes over the focus of the one it replaces. */
let created = "";

const never = () => () => {};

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
  // Only in the browser, where the unsaved copy and the writer's date are.
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  if (!inBrowser) return <Loading />;
  return <PostForm key={bfcacheId} post={post} />;
}

function PostForm({ post }: { post?: Post }) {
  const router = useRouter();
  const uid = useId();
  const copyKey = `unsaved-post-${post?.id ?? "new"}`;
  const [saved, setSaved] = useState(post ? toForm(post) : EMPTY);
  const [form, setForm] = useState<Form>(() => ({ ...saved, ...copy.read(copyKey) }));
  const [status, setStatus] = useState(post?.status);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<ReactNode>(() =>
    Object.keys(changes(form, saved)).length > 0
      ? "Your unsaved text from earlier is back. To discard it, close without saving."
      : "",
  );
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fields = useRef<HTMLFieldSetElement>(null);
  const signIn = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dirty = Object.keys(changes(form, saved)).length > 0;

  useEffect(() => copy.write(copyKey, changes(form, saved)), [copyKey, form, saved]);

  useEffect(() => {
    if (!post || created !== post.id) return;
    created = "";
    heading.current?.focus();
  }, [post]);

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

  function leave(event: { preventDefault: () => void }) {
    if (!dirty) return;
    if (confirm("Leave without saving? Your changes will be lost.")) copy.write(copyKey, {});
    else event.preventDefault();
  }

  function fail(
    result: { status: number; error: string; fields: FieldErrors },
    pressed: HTMLElement,
  ) {
    const problems = { ...result.fields };
    if (problems.title && !form.title.trim()) problems.title = "Add a title (up to 200 characters).";
    // Rendered at once, because the first field with a problem gets the focus below.
    flushSync(() => {
      setBusy(false);
      setErrors(problems);
      if (problems.body) setReading(false); // a hidden field cannot take the focus
    });
    const invalid = fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    // Before the dialog opens, because closing it returns the focus to this element.
    (invalid ?? pressed).focus();
    if (result.status === 401) {
      setNotice("Your session has ended. Nothing you typed is lost: sign in, then save again.");
      signIn.current?.showModal();
    } else if (!post && (result.status === 0 || result.status > 500)) {
      setNotice(
        <>
          The connection broke, so the post may have been saved already. Before you try again,{" "}
          <Link href="/admin" target="_blank">
            check the list (opens a new tab)
          </Link>
          .
        </>,
      );
    } else {
      setNotice(`Not saved. ${result.error}`);
    }
  }

  async function save(next: Post["status"], pressed: HTMLElement) {
    // A half-typed date reads as empty, which would count as today.
    if (fields.current?.querySelector<HTMLInputElement>('[type="date"]')?.validity.badInput) {
      const eventDate = "Complete the date, or clear it to use today.";
      return fail({ status: 400, error: "Check the date.", fields: { eventDate } }, pressed);
    }
    const sent = { ...form, eventDate: form.eventDate || today() };
    const { tech, ...rest } = post ? changes(sent, saved) : sent;
    const input: Partial<Omit<Post, "id" | "slug">> = rest;
    if (tech !== undefined) input.tech = splitTech(tech);
    // "Save changes" leaves the status alone: another tab may have unpublished the post.
    if (!(status === "published" && next === "published")) input.status = next;
    if (Object.keys(input).length === 0) return setNotice("Nothing has changed.");

    setBusy(true);
    setNotice("");
    const result = await request<{ post: Post }>(post ? `/api/posts/${post.id}` : "/api/posts", {
      method: post ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!result.ok) return fail(result, pressed);
    // The answer also holds what other tabs changed.
    const now = result.data.post;
    flushSync(() => {
      setErrors({});
      setForm(toForm(now));
      setSaved(toForm(now));
      setStatus(now.status);
      setBusy(!post);
    });
    if (post) {
      pressed.focus();
      setNotice(now.status === "published" ? "Saved. The site is up to date." : "Saved as a draft.");
    } else {
      // Stays busy, so nothing can be typed into the form that is about to go away.
      created = now.id;
      router.replace(`/admin/edit/${now.id}`);
    }
    // Pages this browser already loaded would otherwise show the old posts for a while.
    router.refresh();
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = ""; // choosing the same file again has to count as a change
    if (!file || uploading) return;
    setUploading(true);
    try {
      (await createImageBitmap(file)).close(); // decodes all of it, so a cut-off file fails
    } catch {
      setUploading(false);
      const image = "This picture cannot be read. Use a complete JPEG, PNG, WebP, AVIF or GIF image.";
      return setErrors((old) => ({ ...old, image }));
    }
    const body = new FormData();
    body.set("file", file);
    const result = await request<{ url: string }>("/api/uploads", { method: "POST", body });
    setUploading(false);
    if (result.ok) set("image", result.data.url);
    else if (result.status === 401) fail(result, input);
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
    // An optional field: once there is a title, an empty summary shows as empty, like on the site.
    summary: form.summary || (form.title ? "" : "Your one-line summary"),
    tech: splitTech(form.tech),
    eventDate: form.eventDate || today(),
    status: "draft",
  };
  const published = status === "published";

  return (
    <>
      <AdminHeader onLeave={leave}>
        <Link href="/admin" className={styles.plain} onNavigate={leave}>
          Close
        </Link>
      </AdminHeader>

      <main className={`sec ${styles.main} ${styles.columns}`}>
        <form
          className={`glass card40 ${styles.editor}`}
          onSubmit={(event) => event.preventDefault()} // Enter in a field must not publish
        >
          <h1 ref={heading} tabIndex={-1} className={styles.title}>{post ? "Edit post" : "New post"}</h1>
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
            <div>
              <div role="group" aria-label="Post text" className={`${styles.tags} ${styles.modes}`}>
                <button type="button" aria-pressed={!reading} onClick={() => setReading(false)} className={styles.tag}>
                  Write
                </button>
                <button type="button" aria-pressed={reading} onClick={() => setReading(true)} className={styles.tag}>
                  Preview
                </button>
              </div>
              {/* Only hidden while previewing, so its undo history and size stay. */}
              {text("body", "The post (Markdown)", <textarea hidden={reading} placeholder="Write the story: the problem, what you did, the result." {...bind("body")} />)}
              {reading && (
                <div role="region" aria-label="Preview of the post" className={styles.read}>
                  {form.body.trim() ? <Markdown>{form.body}</Markdown> : <p className="note">Nothing to preview yet.</p>}
                </div>
              )}
            </div>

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

            <div className={styles.savebar}>
              <button type="button" className="btn" disabled={uploading} onClick={(event) => save("published", event.currentTarget)}>
                {published ? "Save changes" : "Publish"}
              </button>
              <button type="button" className={`glass ${styles.second}`} disabled={uploading} onClick={(event) => save("draft", event.currentTarget)}>
                {published ? "Unpublish" : "Save draft"}
              </button>
              <p role="status" className={styles.notice}>
                {busy ? "Saving…" : notice || (dirty && "Unsaved changes")}
              </p>
            </div>
          </fieldset>
        </form>

        <aside className={styles.preview}>
          <p className="kick">HOW THE CARD WILL LOOK</p>
          {/* The site's own cards. Inert, because their links lead nowhere yet. */}
          <div inert className={styles.cards}>
            <PreviewCards post={preview} />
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
