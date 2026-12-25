# Adding posts by talking to an AI

The site has an MCP server at `/api/mcp`. Connect Claude Code, Claude or ChatGPT to it once, then ask in plain words: "Add a post about the book I just finished", "Show me my drafts", "Publish the one about the trip".

The assistant can list, read, create, change, publish and unpublish posts. It cannot delete them or upload images; for those, use `/admin`. New posts are always drafts, and the assistant is told to publish only when you ask. That last part is an instruction, not a lock, so keep the app's confirmation for write tools switched on.

| App | Token goes in | Needs the site online with HTTPS |
| --- | --- | --- |
| Claude Code | Header | No, `http://localhost:3000` works while `npm run dev` runs |
| Claude (web, desktop, mobile) | Header | Yes |
| ChatGPT (web) | Address | Yes |

## 1. Set up the database, once

Open [`supabase/agent.sql`](../supabase/agent.sql) and replace `https://YOUR-PROJECT.supabase.co` with your `NEXT_PUBLIC_SUPABASE_URL`. Then run all of it in the Supabase SQL Editor, after `schema.sql`. If you skip the replacement, only posts sent with an image are refused.

## 2. Make a token

Run this in the SQL Editor. Make one for each app, with its own name, so you can revoke them separately.

```sql
with new as materialized (
  select 'agent_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as token
), saved as (
  insert into private.agent_tokens (name, hash)
  select 'claude-code', sha256(convert_to(token, 'UTF8')) from new
)
select token from new;
```

Copy the token from the result now. Only its hash is saved, so it cannot be shown again. Anyone with the token can read your drafts and change the site, so treat it like a password.

To see which tokens exist:

```sql
select name, created_at from private.agent_tokens;
```

To revoke one, put its name in this statement. It stops working at once.

```sql
delete from private.agent_tokens where name = 'NAME-TO-REVOKE' returning name;
```

## 3. Connect the app

Replace `YOUR-SITE` with your domain.

### Claude Code

Run this first, on its own, then paste the token and press Enter. Nothing appears while you paste. It keeps the token out of your shell history.

```bash
read -rs TOKEN
```

Then run:

```bash
claude mcp add --transport http --scope user my-site https://YOUR-SITE/api/mcp \
  --header "Authorization: Bearer $TOKEN"
unset TOKEN
claude mcp get my-site
```

`--scope user` makes it available in every folder and saves the token in `~/.claude.json`. Do not use `--scope project`: that writes it to `.mcp.json`, which is usually committed.

### Claude

1. Open [your connectors](https://claude.ai/customize/connectors/yours) and add a custom connector with the address `https://YOUR-SITE/api/mcp`.
2. Add the token as a request header. If the dialog offers **API key**, choose it, paste the token and send it as `Authorization: Bearer`. Otherwise, under **Request headers**, choose `authorization` and enter `Bearer `, with the space, followed by the token.

On a Team or Enterprise plan, an owner adds connectors for the whole organization, and everyone in it would use your token. Use a personal account instead.

### ChatGPT

ChatGPT offers only OAuth or no authentication for custom servers, so it cannot send the token in a header. The token goes in the address instead:

1. On the web, open [Plugins](https://chatgpt.com/plugins), select the plus button, then **Add custom MCP server**. If it is missing, look for **Developer mode** in the settings; your plan or workspace may not allow it.
2. Enter `https://YOUR-SITE/api/mcp/TOKEN` as the server URL and choose **No authentication**.
3. Create the plugin, install it, and pick it in a chat with `@`.

**The risk:** an address is not treated as a secret. The full address, token included, can be saved in the logs of your host (Vercel's request logs, for example), printed by `npm run dev`, and seen by anyone who sees the plugin's settings. Whoever reads it can use it. Make a separate token for ChatGPT, never use this address in a browser or in the other apps, replace the token now and then, and revoke it when you stop using ChatGPT. The way to avoid the risk is OAuth, which this site does not have yet.

## If it does not work

| Answer | Meaning |
| --- | --- |
| 401 | The token is missing, wrong or revoked |
| 403 | The request came from a web page that is not allowed |
| 503 | `agent.sql` has not been run, or the Supabase variables are missing |

Sources, checked in December 2026: [MCP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), [TypeScript SDK](https://ts.sdk.modelcontextprotocol.io/v2/serving/http), [Claude Code](https://code.claude.com/docs/en/mcp), [Claude connectors](https://claude.com/docs/connectors/building/authentication), [ChatGPT](https://developers.openai.com/api/docs/guides/developer-mode).
