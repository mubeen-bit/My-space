"use client";

import { useState, type ChangeEvent } from "react";
import { request } from "@/components/admin/request";

// Vercel refuses request bodies over 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;
const megabytes = (size: number) => `${(size / 1024 / 1024).toFixed(1)} MB`;

/** A JPEG of at most 2560 pixels a side. Null when the browser cannot read the image. */
async function smaller(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}

export default function UploadForm() {
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    input.value = ""; // so that the same file can be chosen again
    if (files.length === 0 || busy) return;
    setBusy(true);
    const say = (line: string) => setLines((all) => [...all, line]);
    for (const file of files) {
      let body: Blob | null = file;
      if (file.size > MAX_BYTES) {
        const agreed = window.confirm(
          `${file.name} is ${megabytes(file.size)} and the limit is 4 MB. Upload a smaller copy?`,
        );
        body = agreed ? await smaller(file) : null;
        if (!body || body.size > MAX_BYTES) {
          say(`${file.name}: not uploaded, it is over 4 MB.`);
          continue;
        }
      }
      // The ticket is after the # so that it never reaches a server log.
      const result = await request<{ left: number }>("/api/uploads/ticket", {
        method: "POST",
        headers: { Authorization: `Bearer ${window.location.hash.slice(1)}` },
        body,
      });
      say(`${file.name}: ${result.ok ? "uploaded." : result.error}`);
      if (result.ok) setLeft(result.data.left);
      else if (result.status === 401) break;
    }
    setBusy(false);
  }

  return (
    <>
      <p>JPEG, PNG, WebP, AVIF or GIF. They go to the public site, so check what is in them.</p>
      {left !== 0 && (
        <label>
          Choose images
          <br />
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            disabled={busy}
            style={{ width: "100%", padding: "14px 0", font: "inherit" }}
            onChange={upload}
          />
        </label>
      )}
      <div role="status">
        {lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
        {busy && <p>Uploading…</p>}
        {!busy && left !== null && (
          <p>
            {left > 0 && `You can add ${left} more. `}
            Go back to the chat and say “done”.
          </p>
        )}
      </div>
    </>
  );
}
