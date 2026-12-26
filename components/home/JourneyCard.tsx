import Image from "next/image";
import Link from "next/link";
import styles from "./Journey.module.css";

/** One post on a journey line. Fills its parent, which is 196px wide on desktop. */
export default function JourneyCard({
  title,
  meta,
  note,
  href,
  image,
  photos = false,
  newest = false,
}: {
  title: string;
  /** Small line above the title. */
  meta: string;
  note?: string;
  /** Links the title. */
  href?: string;
  image?: string | null;
  /** Only journeys with photos show `image`. */
  photos?: boolean;
  newest?: boolean;
}) {
  return (
    <div className={`glass gcard ${styles.card} ${newest ? styles.newest : ""}`}>
      {photos && image && (
        <div className={styles.photo}>
          <Image src={image} alt="" fill sizes="(max-width: 640px) 100vw, 196px" />
        </div>
      )}
      {/* Bracketed titles are sample posts. */}
      {photos && !image && title.startsWith("[") && (
        <div aria-hidden="true" className={`ph ${styles.photo}`}>
          [PHOTO FROM {title.replace(/[[\]]/g, "")}]
        </div>
      )}
      <p className={`kick ${styles.meta}`}>{meta}</p>
      <p className={`name ${styles.title}`}>{href ? <Link href={href}>{title}</Link> : title}</p>
      {note && <p className={`note ${styles.text}`}>{note}</p>}
    </div>
  );
}
