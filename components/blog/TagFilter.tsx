import Link from "next/link";
import type { Tag } from "@/lib/types";
import { blogUrl, tagLabels } from "./tags";
import styles from "./TagFilter.module.css";

const options: [Tag | undefined, string][] = [
  [undefined, "All"],
  ...(Object.entries(tagLabels) as [Tag, string][]),
];

/** `active` is null while the URL is not known yet: no option is marked. */
export default function TagFilter({ active }: { active: Tag | undefined | null }) {
  return (
    <nav aria-label="Filter posts by tag" className={styles.filter}>
      {options.map(([tag, label]) => (
        <Link
          key={label}
          href={blogUrl(tag)}
          className="glass"
          aria-current={tag === active ? "true" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
