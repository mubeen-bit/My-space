import { route } from "@/lib/api";
import { serveMcp } from "../server";

// Only for ChatGPT, which cannot send a fixed header. An address ends up in server logs, so
// every other app should use /api/mcp with the token in the Authorization header.
export const POST = route(
  async (request: Request, { params }: RouteContext<"/api/mcp/[token]">) =>
    serveMcp(request, (await params).token),
);
