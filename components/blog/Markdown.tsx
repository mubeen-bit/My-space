import Image from "next/image";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingLevels } from "./heading-levels";
import styles from "./Markdown.module.css";

// Pictures in our own bucket, the only ones next.config.ts lets Next resize.
const bucket = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL("/storage/v1/object/public/images/", process.env.NEXT_PUBLIC_SUPABASE_URL).href
  : null;

// Focusable, so wide code and tables also scroll with the keyboard.
const components: Components = {
  // Loaded as the reader scrolls to them, at the size the column needs.
  img: ({ src, alt = "", title }) => {
    if (typeof src !== "string" || !src) return null;
    if (bucket && src.startsWith(bucket) && !src.includes("?")) {
      return (
        <Image
          src={src}
          alt={alt}
          title={title}
          width={0}
          height={0}
          sizes="(max-width: 800px) 100vw, 760px"
          quality={90}
          style={{ width: "100%", height: "auto" }}
        />
      );
    }
    // eslint-disable-next-line @next/next/no-img-element -- other hosts cannot be resized
    return <img src={src} alt={alt} title={title} loading="lazy" decoding="async" />;
  },
  pre: ({ children }) => (
    <pre tabIndex={0} role="group" aria-label="Code">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className={styles.table} tabIndex={0} role="group" aria-label="Table">
      <table>{children}</table>
    </div>
  ),
};

/** HTML in the source shows as text, and unsafe link protocols are dropped (react-markdown defaults). */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className={styles.prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm, headingLevels]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
