import { HttpError, readBody, route } from "@/lib/api";
import { MAX_BYTES, storeWithTicket } from "@/lib/images";

/**
 * One image as the raw body, with a ticket from the MCP tool create_upload_link as the bearer
 * token. Answers with its `url` and how many images the ticket has `left`.
 */
export const POST = route(async (request: Request) => {
  const ticket = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!ticket) throw new HttpError(401, "Open the upload link from the chat again.");
  const body = await readBody(request, MAX_BYTES);
  return Response.json(await storeWithTicket(ticket, new Uint8Array(await body.arrayBuffer())), {
    status: 201,
  });
});
