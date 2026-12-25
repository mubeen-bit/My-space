import { unstable_rethrow } from "next/navigation";
import { validatePost, type FieldErrors, type PostInput } from "./schema";
import { isConfigured, serverClient } from "./supabase";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: FieldErrors,
  ) {
    super(message);
  }
}

/** Database errors a caller can act on, by Postgres code. */
function fromDatabase(code: unknown): HttpError | null {
  if (typeof code !== "string") return null;
  if (code === "23505") return new HttpError(409, "A post with this slug already exists.");
  if (code === "42501") return new HttpError(403, "Not allowed.");
  // Check violations and malformed values that got past validatePost.
  if (code === "23514" || /^22...$/.test(code)) return new HttpError(400, "Invalid value.");
  return null;
}

/** Wraps a route handler: every error becomes JSON, unexpected ones are only logged. */
export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      unstable_rethrow(error); // Next's own control flow, not a failure
      const known =
        error instanceof HttpError ? error : fromDatabase((error as { code?: unknown })?.code);
      if (known) {
        return Response.json(
          { error: known.message, fields: known.fields },
          { status: known.status },
        );
      }
      console.error(error);
      return Response.json({ error: "Something went wrong." }, { status: 500 });
    }
  };
}

/** Returns a Supabase client acting as the signed-in admin, or throws 401, 403 or 503. */
export async function requireAdmin(request: Request) {
  if (!isConfigured) throw new HttpError(503, "The database is not configured yet.");

  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (authorization && !token) throw new HttpError(401, "Expected a bearer token.");
  // Browsers attach cookies to requests from other sites, but never a bearer token, and
  // page scripts cannot forge Sec-Fetch-Site.
  if (!token && request.headers.get("sec-fetch-site") !== "same-origin") {
    throw new HttpError(403, "Cross-site request refused.");
  }

  const db = await serverClient(token);
  const { data, error } = await db.auth.getUser(token);
  // Status 0, 429 and 5xx mean the auth server failed, not that the caller is signed out.
  if (error && (!error.status || error.status === 429 || error.status >= 500)) throw error;
  if (error || !data.user) throw new HttpError(401, "Sign in first.");

  const { data: isAdmin } = await db.rpc("is_admin").throwOnError();
  if (isAdmin !== true) throw new HttpError(403, "Not allowed.");
  return db;
}

/** Reads the body, to parse with json() or formData(). Throws 413 above maxBytes. */
export async function readBody(request: Request, maxBytes: number): Promise<Response> {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  // Counts the bytes, as Content-Length can be missing. The rest of a body that is too
  // large is read but not kept: answering before it has arrived makes clients report a
  // broken connection instead of this error.
  await request.body?.pipeTo(
    new WritableStream({
      write(chunk) {
        size += chunk.byteLength;
        if (size <= maxBytes) chunks.push(chunk);
        else chunks.length = 0;
      },
    }),
  );
  if (size > maxBytes) throw new HttpError(413, "The request is too large.");
  return new Response(new Blob(chunks), { headers: request.headers });
}

/** Reads and validates the post fields in a JSON body. */
export async function readPostInput(request: Request): Promise<Partial<PostInput>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new HttpError(415, "Send JSON.");
  }
  const text = await readBody(request, 1024 * 1024);
  const body: unknown = await text.json().catch(() => {
    throw new HttpError(400, "The body is not valid JSON.");
  });
  const result = validatePost(body);
  if ("errors" in result) throw new HttpError(400, "Some fields are not valid.", result.errors);
  return result.value;
}
