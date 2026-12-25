import { HttpError, readBody, requireAdmin, route } from "@/lib/api";

// Same limits as the images bucket in supabase/schema.sql.
const MAX_BYTES = 5 * 1024 * 1024;

/** The real type from the first bytes: the name and type sent by the client can lie. */
function sniff(bytes: Uint8Array): string | null {
  const head = String.fromCharCode(...bytes.subarray(0, 12));
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return "png";
  if (head.startsWith("\xff\xd8\xff")) return "jpeg";
  if (/^GIF8[79]a/.test(head)) return "gif";
  if (/^RIFF[^]{4}WEBP/.test(head)) return "webp";
  if (/^[^]{4}ftypavi[fs]/.test(head)) return "avif";
  return null;
}

/** Multipart form with the image in `file`. Answers with the `url` to store on a post. */
export const POST = route(async (request: Request) => {
  const db = await requireAdmin(request);
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    throw new HttpError(415, "Send a multipart form.");
  }
  const body = await readBody(request, MAX_BYTES + 64 * 1024); // room for the form around the file
  const form = await body.formData().catch(() => {
    throw new HttpError(400, "The form is not valid.");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Send the image in the field `file`.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "The image can be at most 5 MB.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) throw new HttpError(415, "Use a JPEG, PNG, WebP, AVIF or GIF image.");

  const images = db.storage.from("images");
  const { data, error } = await images.upload(`${crypto.randomUUID()}.${type}`, bytes, {
    contentType: `image/${type}`,
    cacheControl: "31536000", // names are never reused
  });
  if (error) throw error;
  return Response.json({ url: images.getPublicUrl(data.path).data.publicUrl }, { status: 201 });
});
