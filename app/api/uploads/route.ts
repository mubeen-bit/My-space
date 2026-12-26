import { HttpError, readBody, requireAdmin, route } from "@/lib/api";
import { MAX_BYTES, storeImage } from "@/lib/images";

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
  const url = await storeImage(db, new Uint8Array(await file.arrayBuffer()));
  return Response.json({ url }, { status: 201 });
});
