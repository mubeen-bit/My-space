"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { Suspense } from "react";
import { profile } from "@/lib/profile";

/** The segment is only known at request time on routes with params, hence the boundary. */
export default function Footer() {
  return (
    <Suspense>
      <VisitorFooter />
    </Suspense>
  );
}

function VisitorFooter() {
  if (useSelectedLayoutSegment() === "admin") return null;
  const { email, github, linkedin, youtube, instagram } = profile;
  return (
    <footer className="sec ft" id="contact">
      <div className="glass card40">
        <div className="ft-talk">
          <h2>
            Want to talk? <em>I&apos;d like that.</em>
          </h2>
          {email && <a href={`mailto:${email}`}>{email}</a>}
        </div>
        {(github || linkedin || youtube || instagram) && (
          <nav aria-label="Elsewhere">
            {github && <a href={github}>GitHub</a>}
            {linkedin && <a href={linkedin}>LinkedIn</a>}
            {youtube && <a href={youtube}>YouTube</a>}
            {instagram && <a href={instagram}>Instagram</a>}
          </nav>
        )}
      </div>
    </footer>
  );
}
