"use client";

import Header from "@/components/Header";
import LoadError from "@/components/LoadError";

export default function PageError() {
  return (
    <>
      <Header />
      <main className="sec" style={{ paddingTop: 72 }}>
        <LoadError />
      </main>
    </>
  );
}
