import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingLevels } from "./heading-levels";
import styles from "./Markdown.module.css";

// Focusable, so wide code and tables also scroll with the keyboard.
const components: Components = {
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
