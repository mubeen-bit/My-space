import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError } from "./api";
import { publicClient } from "./supabase";

// Same limits as the images bucket in supabase/schema.sql.
export const MAX_BYTES = 5 * 1024 * 1024;

/** The real type from the first bytes: the name and type sent by the client can lie. */
function imageType(bytes: Uint8Array): string {
  const head = String.fromCharCode(...bytes.subarray(0, 12));
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return "png";
  if (head.startsWith("\xff\xd8\xff")) return "jpeg";
  if (/^GIF8[79]a/.test(head)) return "gif";
  if (/^RIFF[^]{4}WEBP/.test(head)) return "webp";
  if (/^[^]{4}ftypavi[fs]/.test(head)) return "avif";
  throw new HttpError(415, "Use a JPEG, PNG, WebP, AVIF or GIF image.");
}

/** Checks the image and stores it under the name that nameFor returns. Returns its public URL. */
export async function storeImage(
  db: SupabaseClient,
  bytes: Uint8Array<ArrayBuffer>,
  nameFor = async (type: string) => `${crypto.randomUUID()}.${type}`,
): Promise<string> {
  if (bytes.length > MAX_BYTES) throw new HttpError(413, "The image can be at most 5 MB.");
  const type = imageType(bytes);
  const images = db.storage.from("images");
  const name = await nameFor(type);
  const upload = () =>
    images.upload(name, bytes, {
      contentType: `image/${type}`,
      cacheControl: "31536000", // names are not reused
    });
  let { error } = await upload();
  if (error) {
    ({ error } = await upload());
    // The first try did store it, only its answer was lost.
    if (error && "statusCode" in error && error.statusCode === "409") error = null;
  }
  if (error) throw error;
  return images.getPublicUrl(name).data.publicUrl;
}

// Uploads for the MCP server, through the functions in supabase/agent.sql. A ticket is a
// secret that stores a fixed number of images, for half an hour.

export async function createTicket(token: string, images: number) {
  const { data } = await publicClient()
    .rpc("agent_create_upload", { token, images })
    .single()
    .throwOnError();
  return data as { upload_id: string; ticket: string; expires_at: string };
}

/** Spends one image of the ticket, but only once the image is known to be good. */
export async function storeWithTicket(ticket: string, bytes: Uint8Array<ArrayBuffer>) {
  const db = publicClient();
  let left: number | undefined;
  const url = await storeImage(db, bytes, async (type) => {
    const { data, error } = await db.rpc("agent_claim_upload", { ticket, type }).single();
    if (error?.code === "28000") throw new HttpError(401, "This upload link has expired or is used up. Ask for a new one in the chat.");
    if (error) throw error;
    const claim = data as { name: string; images_left: number };
    left = claim.images_left;
    return claim.name;
  }).catch((error) => {
    if (error instanceof HttpError || left === undefined) throw error;
    console.error("Storing an image failed:", error);
    const next = left > 0 ? "Try again." : "Ask for a new upload link in the chat.";
    throw new HttpError(502, `The image could not be stored. ${next}`);
  });
  return { url, left };
}

/** Public URLs of the images that arrived through one ticket, in order. */
export async function ticketImages(token: string, uploadId: string): Promise<string[]> {
  const db = publicClient();
  const { data } = await db.rpc("agent_get_uploads", { token, upload_id: uploadId }).throwOnError();
  const images = db.storage.from("images");
  return (data as string[]).map((name) => images.getPublicUrl(name).data.publicUrl);
}
