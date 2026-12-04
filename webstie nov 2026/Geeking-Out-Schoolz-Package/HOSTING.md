# Hosting the Geeking Out store and Claude guide

## Shared requirements

- Serve the site at a domain or subdomain root, such as `https://geekingout.net/`. Asset, page and API paths start with `/`. Pasting the HTML into a CMS content field or hosting under `/my-site/` is not supported by this build.
- Serve the full contents of `website/`, including its hidden `.htaccess` file if using Apache. Keep directory structure and filename case. `/services/` must serve `services/index.html`, not the homepage. Return `404.html` with a 404 status for unknown paths.
- Only `website/` is public. Never expose `backend/`, `source/`, `.env` files or this archive as public website content.
- Use HTTPS, allow WebGL and JavaScript, and keep the supplied models, PBR materials, HDR, fonts and license files. The browser games and store do not need a database.
- The browser sends JSON POST requests to `/api/concierge` on its own domain. Allow at least 30 seconds for that route. Preserve the request body, Content-Type, Origin and Sec-Fetch-Site headers. Do not cache API responses.

## Option A — Node runs the website and chat

Use Node.js 22.18 or newer. There are no Node runtime dependencies to install.

1. Put this package in a private application directory on the server.
2. Copy `backend/.env.example` to `backend/.env`. Set the real API key privately and set `PUBLIC_ORIGIN` to the exact public origin. Keep `API_ONLY=false`.
3. Run `npm start` from the package root. By default it listens on `127.0.0.1:3000`; put the host's HTTPS reverse proxy in front of it. If a managed application platform requires an externally bound port, set `BIND_HOST=0.0.0.0` and use the platform's private environment settings/port.
4. Configure the platform to keep the process running and restart it after crashes or environment changes. No special storage is required.

For a local preview, set `PUBLIC_ORIGIN=http://127.0.0.1:3000` in the environment file, then visit that exact address. The Node environment file is loaded by `npm start`; directly running the JavaScript file does not load the file automatically. Production secrets can instead be injected by the hosting platform, in which case no environment file is needed.

`PUBLIC_ORIGIN` pins the public URL used by the chat's origin check, including when HTTPS ends at a proxy. The adapter discards visitor-supplied `CF-Connecting-IP`. By default it uses the socket's IP. Set `TRUST_PROXY=true` **only** if a trusted proxy is the only network path to the Node process and it overwrites `X-Forwarded-For` with a verified visitor IP. Otherwise leave it false. Sharing one proxy IP also shares one visitor quota.

## Option B — Schoolz serves static files; Node handles chat

Upload the **contents** of `website/` into Schoolz's public document root. Run the Node server privately with the same configuration as option A, but set `API_ONLY=true`. Have Schoolz forward `POST /api/concierge` to that server, keeping the full path and browser Origin. Use `PUBLIC_ORIGIN=https://YOUR-PUBLIC-DOMAIN` on the Node server even when the proxy connects over a private HTTP address.

An example Nginx integration for the hosting administrator follows. Substitute the actual public document root. TLS/domain configuration belongs to the host.

```nginx
root /srv/geeking-out/website;
index index.html;
error_page 404 /404.html;

location /api/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_read_timeout 30s;
    proxy_connect_timeout 5s;
}

location / {
    try_files $uri $uri/ =404;
}

location ~ /\. {
    deny all;
}
```

In this exact proxy arrangement, bind Node to localhost and set `TRUST_PROXY=true` for separate visitor limits. If a CDN sits before Nginx, the administrator must configure trusted real-IP processing so `$remote_addr` represents the verified visitor, not a client-supplied header.

This package does not assume Schoolz has an existing `/api/concierge` feature or a particular upload interface. A CMS integration needs the route above. If Schoolz already uses `/api/`, reserve the exact concierge endpoint without disturbing other CMS APIs.

## Option C — Cloudflare hosts both frontend and backend

This is a standalone hosting alternative when the CMS cannot execute or proxy an API. It uses the same files and company content. It does not require the former Sites account, project ID or authentication.

From the package root, using an account that owns the intended Worker:

```sh
npx wrangler@4.92.0 login
npx wrangler@4.92.0 secret put ANTHROPIC_API_KEY --config backend/wrangler.jsonc
npx wrangler@4.92.0 deploy --config backend/wrangler.jsonc
```

The secret command prompts privately; do not include the key in a command or configuration file. For a brand-new Worker, accept Wrangler's prompt to create the named Worker first. Alternatively set an encrypted `ANTHROPIC_API_KEY` secret in the Cloudflare dashboard and deploy again. The supplied config sets the nonsecret Haiku model. If the account needs a different Worker name, change `name` in `backend/wrangler.jsonc` before creating the secret and deploying.

The Worker serves `website/` through its `ASSETS` binding and handles `/api/*` first. Once deployed, visit its returned HTTPS URL to test both the store and guide. For the company domain, configure a Cloudflare Worker custom domain or appropriate route, and run the domain helper before the final deployment. These steps change hosting only when you execute them.

Do not point the current browser code directly at a separate `workers.dev` API URL; cross-origin chat is deliberately unsupported. Proxying Schoolz to a Worker would need an additional gateway that validates/reconstructs the public origin and forwards trusted visitor identity. Use the supplied Node proxy arrangement or host the whole site on the Worker instead.

## Claude request contract and operation

`POST /api/concierge`, `Content-Type: application/json`:

```json
{"messages":[{"role":"user","content":"What services do you offer?"}],"mode":"text"}
```

Success returns `reply`, local navigation `links`, and `model`. The bundled backend contains the current company services, eight products (including Mumu and Staffy), team roles and FAQs. Update `source/src/content.ts` and rebuild both outputs when company facts change. The guide cannot browse, book appointments or execute actions.

Runtime requirements are server-only `ANTHROPIC_API_KEY`, outbound HTTPS access to `api.anthropic.com`, and an Anthropic account able to use the configured model. The default upstream timeout is 20 seconds. The backend has bounded in-memory limits of 20 requests per visitor per five minutes, 200 total per five minutes and 10 concurrent calls per process/Worker instance. These reset on restart and are not shared across replicas. Use hosting-provider rate controls and Anthropic spending limits for a public deployment; no database-backed limiter is included.

Chat clears on reload or Clear conversation. This application does not persist messages or log raw conversations, keys or IPs; hosting-provider access logs and Anthropic processing follow those providers' settings. API responses use `Cache-Control: no-store`.

## Optional voice

Voice input uses the visitor's browser SpeechRecognition API when available; browser recognition may send audio to its own speech service. The user reviews the transcript and manually sends the question. Optional read-aloud uses browser speech synthesis. Typed chat remains available on unsupported browsers. No additional voice server, SDK or credential is needed.

Use HTTPS and permit microphone access. If Schoolz embeds the site in an iframe, the parent must allow the microphone, scripts, same-origin behavior and WebGL; top-level hosting is preferable. A host header such as `Permissions-Policy: microphone=()` will disable voice.

## Other integrations and caching

The project/contact form still sends to the company's existing Google Apps Script lead endpoint. No real lead submission was made during packaging. Confirm that its deployment still accepts requests from the new domain and returns readable success JSON after redirects. Social, product and Credly buttons keep their original external destinations.

Serve JavaScript as JavaScript, CSS as CSS, `.glb` as `model/gltf-binary`, `.json` as JSON and fonts with their proper MIME types. The supplied Node server handles these. Hashed `/assets/` files can be cached long-term; revalidate HTML. Do not apply immutable/year-long caching to unversioned public images, fonts or models: clear their cache after replacements. The export's Apache config uses long caching only for hashed application assets.

If the host enforces Content Security Policy, allow same-origin scripts/assets, `blob:` workers used by the 3D library, the necessary WASM compilation where applicable, and the existing Google Apps Script form request/redirect destinations. Do not add a restrictive policy without testing the scene and form. Anthropic is called by the server, not the browser.

## Verification and troubleshooting

```sh
npm run check
npm test
npm run check:chat -- https://YOUR-PUBLIC-DOMAIN
```

The first two commands are local and make no provider calls. The last sends **one real Claude question**, so run it only after the key and destination are configured. It never reads or prints your key. Also test clicking both robots, a deep page refresh, keyboard/touch movement, a cabinet game, typed chat, and voice on a supported browser.

| Symptom | Likely fix |
| --- | --- |
| Store loads, guide gets 404 or HTML | `/api/concierge` is being served as static content. Configure the Node/Worker route. |
| Chat returns 503 `not_configured` | Add the server secret and restart/redeploy. The ZIP intentionally contains no key. |
| Chat returns 403 `origin` | Check HTTPS, `PUBLIC_ORIGIN`, exact hostname/port, forwarded Origin and same-origin routing. |
| Chat returns 502 | Check outbound Anthropic access, API key validity, model access and provider/account logs. |
| Chat returns 429 | Wait for the quota window; check account limits and trusted visitor-IP forwarding. |
| Chat returns 504 | Check provider/network availability and proxy timeout; do not automatically retry repeated paid calls. |
| A deep URL or model fails | Preserve directory structure, directory indexes, file case and binary MIME types. |
| Voice is missing or silent | Use supported browser/HTTPS and microphone permission, or type the question. Read-aloud is opt-in. |
| New files show old scene | Purge the CMS/CDN cache and revalidate HTML. |

## Reference documentation

- [Schoolz official site](https://schoolz.me/) — managed platform overview; custom runtime/API capabilities must be confirmed with the host.
- [Cloudflare static asset binding](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Cloudflare secret configuration](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Cloudflare Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Node environment-file option](https://nodejs.org/api/cli.html#--env-filefile)
