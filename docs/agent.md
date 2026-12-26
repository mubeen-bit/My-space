# Adding posts by talking to an AI

The site has an MCP server at `/api/mcp`. Connect Claude Code, Claude or ChatGPT to it once, then ask in plain words: "Add a post about the book I just finished", "Show me my drafts", "Publish the one about the trip".

The assistant can list, read, create, change, publish and unpublish posts, and add images and links. It cannot delete anything; use `/admin` for that.

**Live or draft:** say "post it live" and it saves and publishes in one go. Say "draft", or nothing, and it stays a draft until you say "publish it". The site always saves a draft first, but the choice to publish is an instruction to the assistant, not a lock, so keep the app's confirmation for write tools switched on.

| App | Token goes in | Needs the site online with HTTPS |
| --- | --- | --- |
| Claude Code | Header | No, `http://localhost:3000` works while `npm run dev` runs |
| Claude (web, desktop, mobile) | Header | Yes |
| ChatGPT (web) | Address | Yes |

## 1. Set up the database, once

Paste all of [`supabase/agent.sql`](../supabase/agent.sql) into the Supabase SQL Editor, after `schema.sql` has been run. In the line marked `EDIT THIS`, replace `https://YOUR-PROJECT.supabase.co` with your `NEXT_PUBLIC_SUPABASE_URL`, then run it. The result should say `Ready, for` and your address.

**If you ran an older copy, run the new one the same way.** Images need it. Your tokens keep working.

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
4. After the site's tools change, as they did when images were added, open the plugin's settings and refresh it. Otherwise ChatGPT keeps using the old list of tools.

**The risk:** an address is not treated as a secret. The full address, token included, can be saved in the logs of your host (Vercel's request logs, for example), printed by `npm run dev`, and seen by anyone who sees the plugin's settings. Whoever reads it can use it. Make a separate token for ChatGPT, never use this address in a browser or in the other apps, replace the token now and then, and revoke it when you stop using ChatGPT. The way to avoid the risk is OAuth, which this site does not have yet.

## 4. Images and links

| App | An image you attach | What happens |
| --- | --- | --- |
| Claude Code | Works for a file on your computer | It uploads the file itself with a one-time command. Give the path or drag the file in; a pasted screenshot may have no file behind it |
| ChatGPT (web) | Works | ChatGPT hands the file to the site. If that fails, as some people report on mobile, you get an upload link |
| Claude (web, desktop, mobile) | **Cannot be passed on** | You get a link to a page on your site. Pick the images there, then say "done" in the chat |

Claude does see the picture you attach, so it can write about it, but it only sends files to connectors listed in Anthropic's directory. A connector you add yourself, like this one, gets none. The same goes for Claude Code, which is why it uses a command.

In every app you can also paste a public `https` link straight to an image file, and the site copies it. A link to a web page with an image on it does not work. Only use pictures you are allowed to publish.

Things to say:

- **Claude Code:** "Write a post about my Lisbon trip and post it live. Use ~/Pictures/tram.jpg as the cover and ~/Pictures/view.jpg after the second paragraph."
- **ChatGPT**, with the images attached: "@my-site Make a draft about this workshop. First photo is the cover, put the other one near the end. Link to https://example.com/workshop."
- **Claude:** "Draft a post about the book I finished, with a cover photo. Give me the upload link." Upload, then: "Done. Looks good, publish it."

Good to know:

- JPEG, PNG, WebP, AVIF or GIF. Up to 5 MB from ChatGPT or a link, and 4 MB through the upload page or Claude Code, because Vercel refuses larger requests. For a bigger file the upload page asks before it makes a smaller copy.
- An upload link works for 30 minutes and only for the number of images it was made for, 1 to 10. Anyone who has it can use it until then, so do not share it. It cannot read, replace or delete anything.
- The site checks that a file really is an image. Someone with an upload link who sends a file to Supabase directly skips that check; Supabase then checks only the size and the type the sender claims.
- Images are public as soon as they are uploaded, even while the post is a draft, though nobody knows the address. A photo can hold the place where it was taken; turn off location when you share it if that matters.
- The upload link points to `NEXT_PUBLIC_SITE_URL`, or to your Vercel domain when that is not set.

## If it does not work

| Answer | Meaning |
| --- | --- |
| 401 | The token is missing, wrong or revoked |
| 403 | The request came from a web page that is not allowed |
| "missing the newest functions" | Run the new `agent.sql`, see step 1 |
| "Set the project URL" | Edit the marked line in `agent.sql` and run it again |
| 503 | `agent.sql` has not been run, or the Supabase variables are missing |

Sources, checked in December 2026: [MCP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), [TypeScript SDK](https://ts.sdk.modelcontextprotocol.io/v2/serving/http), [Claude Code](https://code.claude.com/docs/en/mcp), [Claude connectors](https://claude.com/docs/connectors/building/authentication) and [their file transfers](https://support.claude.com/en/articles/18534325-send-files-to-connected-apps-and-save-files-from-them), [ChatGPT](https://developers.openai.com/api/docs/guides/developer-mode) and [its file inputs](https://developers.openai.com/apps-sdk/reference), [Vercel limits](https://vercel.com/docs/functions/limitations).
