# Mubeen's portfolio

Personal site of Mubeen, AI Engineer and content creator: a home page, a portfolio, a blog and a private editor at `/admin`. Built with Next.js 16 (App Router, Cache Components). Posts, images and sign-in live in Supabase.

## Where a post appears

Everything on the site is a post, and its tags decide where it shows. A post can have several tags.

| Tag | Home | Portfolio |
| --- | --- | --- |
| `work` | | Work projects |
| `personal` | | Personal projects |
| `learning` | Learnings line | Learnings |
| `achievement` | | Achievements |
| `book` | Books line | |
| `adventure` | Adventure line | |

- Every published post with a body also appears in `/blog` and has its own page, `/blog/<slug>`. Without tags, it shows only there.
- A post without a body is only a card, with no page of its own.
- Drafts show only in `/admin`.
- The event date decides the order, newest first.

## Local setup

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase, `npm run dev` shows sample posts, but the editor and `npm run build` need a database. To connect one, follow [supabase/README.md](supabase/README.md).

## Environment variables

Put these in `.env.local`, which git ignores. Next.js builds the `NEXT_PUBLIC_` values into the site, so build again after changing one.

| Name | Needed | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable key, never the secret key |
| `NEXT_PUBLIC_SITE_URL` | No | Public address with `https://`, used in the sitemap, `robots.txt` and link previews |

Without `NEXT_PUBLIC_SITE_URL`, the site uses the production domain Vercel provides in `VERCEL_PROJECT_PRODUCTION_URL`, then `http://localhost:3000`.

## API routes

| Route | Access | Does |
| --- | --- | --- |
| `GET /api/posts?tag=book&page=2` | Public | Lists published posts, 12 per page; both parameters are optional |
| `GET /api/posts/<slug>` | Public | Returns one published post |
| `POST /api/posts` | Admin | Creates a post from JSON; only `title` is required, and it starts as a draft |
| `PATCH /api/posts/<id>` | Admin | Changes the fields sent |
| `DELETE /api/posts/<id>` | Admin | Deletes the post |
| `POST /api/uploads` | Admin | Stores the image in the form field `file` (at most 5 MB) and returns its `url` |
| `POST /api/uploads/ticket` | Upload ticket | Stores the image sent as the raw body; the MCP server makes the tickets |
| `POST /api/mcp` | Agent token | MCP server, for adding posts from Claude Code, Claude or ChatGPT: see [docs/agent.md](docs/agent.md) |

Admin routes accept the session cookie from the site itself, or a Supabase access token as `Authorization: Bearer <token>`. Changes made through the API show on the next visit; edits made in the Supabase dashboard take about a minute.

## Checking the code

```bash
npx next typegen && npx tsc --noEmit
npm run lint
node lib/schema.test.mjs
node components/home/journey-path.test.mjs
node components/blog/heading-levels.test.mjs
npm run build
```

The three `node` tests need Node.js 22.18 or newer. The build reads the published posts, so Supabase must be set up and reachable.

## Deploying to Vercel

1. Set up Supabase with [supabase/README.md](supabase/README.md).
2. Push the repository to GitHub and import it in Vercel. The default Next.js settings work.
3. Add the two Supabase variables from the table above, and `NEXT_PUBLIC_SITE_URL` if you have your own domain.
4. Deploy. If you add a domain or change a variable later, redeploy.
5. Check `/sitemap.xml` and `/robots.txt` for the right address, then sign in at `/admin` and publish a test post.
