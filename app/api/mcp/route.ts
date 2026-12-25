import { route } from "@/lib/api";
import { serveMcp } from "./server";

// MCP server for the owner's AI assistants: see docs/agent.md. The token is one made with
// supabase/agent.sql, not a Supabase session.
export const POST = route((request: Request) =>
  serveMcp(request, request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1]),
);
