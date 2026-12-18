# Geeking Out — Schoolz upload package

Everything for the current 3D website is included: pages, models, textures, fonts, games, Claude chat backend, and editable source. There is no build step required to use the supplied website and backend.

**Give this entire package to the person setting up Schoolz hosting. Upload only the contents of `website/` into the public website root. Keep `backend/`, `source/`, and configuration files outside the public website. Your Anthropic API key is deliberately not included.**

## Choose the hosting setup

| What Schoolz supports | What to do |
| --- | --- |
| Node.js applications | Run the supplied Node server. It can serve both the site and chat. See `HOSTING.md`, option A. |
| Static files plus a server/API reverse proxy | Upload `website/`; run the Node backend privately and forward `/api/concierge` to it. See option B. |
| Static files only, without server/API routing | The store and games work, but Claude chat cannot work from a static upload alone. Schoolz must add an API route/proxy, or the whole site can run on the included Cloudflare Worker. See option C. |

Schoolz's public site does not document custom Node or API hosting. These are hosting requirements, not a claim that its CMS already offers those controls. `SCHOOLZ-HANDOFF.txt` is a short setup request you can send to your CMS administrator.

## Keep Claude connected

1. Add `ANTHROPIC_API_KEY` in the hosting provider's **private server secrets**. For the Node server, you can copy `backend/.env.example` to `backend/.env`, fill it in privately, and run `npm start` from this package folder. Never put that file in `website/`.
2. Set `PUBLIC_ORIGIN` to the exact HTTPS address visitors use, such as `https://geekingout.net`. The browser and chat must share that origin; the browser sends chat to `/api/concierge`.
3. Keep `ANTHROPIC_MODEL=claude-haiku-5-5`, the model currently configured for this project. The destination Anthropic account needs access and available billing/credits. If that model is unavailable, select an available Claude Haiku model in the server setting.
4. Open the site, click the robot or **Ask guide**, and ask about services. Voice is optional and uses browser speech features. No extra voice API key is required.

The key previously saved on your Mac or existing hosting does **not** transfer automatically. Add it privately to the new host. Changing a Node environment file requires a server restart; Cloudflare secrets are set through its dashboard or CLI.

## Domain and search engines

The included files use `https://geekingout.net` for page metadata. Search indexing is initially disabled for staging. Before the real domain goes live, run this from the package folder, then upload the updated `website/` files:

```sh
node tools/configure-domain.mjs https://geekingout.net --index
```

For a staging domain, replace the address and use `--noindex`. This updates metadata, the social preview image URL, sitemap and robots settings without rebuilding the graphics. It does not change DNS or publish anything.

### What search engines and AI assistants are given

Each build writes three files beside the pages, all from the pages themselves:

- `sitemap.xml` lists every indexable page with the day its content last changed. Those days are kept in `site-lastmod.json` (tracked in git): a page keeps its date until the words or markup inside its `<main>` change, so a rebuild alone moves nothing. Commit that file with the change that moved it.
- `llms.txt` is the site in one plain-text file for AI assistants: each page's own title and description from `source/src/routes.ts`. Nothing in it is written by hand.
- `robots.txt` allows everything once `--index` is on.

The FAQ page, each service page, Sunny's page and each case study also carry structured data built from the same lists the page draws; `source/scripts/verify-site.mjs` fails the build if the two disagree.

## What's included

- `website/` — ready-to-upload public files, including all routes and 3D assets.
- `backend/` — bundled Claude backend, dependency-free Node host, Cloudflare config and a blank server environment template.
- `source/` — editable application code, asset licenses, locked dependencies and a portable rebuild command.
- `HOSTING.md` — server setup, reverse proxy, voice, troubleshooting and maintenance.
- `SCHOOLZ-HANDOFF.txt` — concise instructions for the hosting administrator.
- `tools/`, `PACKAGE-MANIFEST.json`, `SHA256SUMS.txt` — setup helpers and integrity checks.

From this folder, `npm run check` checks the packaged files and `npm test` runs local backend tests without contacting Anthropic. For future edits, see `source/README.md`.
