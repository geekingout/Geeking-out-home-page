# Editable website source

The adjacent `../website/` and `../backend/worker.mjs` are already built. Editing this folder is optional. Node.js22.18+ and npm are required to rebuild.

```sh
npm ci
npm test
npm run build
```

The build uses Vite without Sites tooling. It creates all page documents, verifies their content and local links, bundles the secure Claude handler, and replaces the adjacent `website/` and `backend/worker.mjs`. It preserves the origin/indexing selection in `../site-config.json` and refreshes the package manifest. Keep this folder beside `website/`, `backend/` and `tools/` when building. Deploy both outputs after company-content changes.

Useful editing points:

- `src/content.ts`: company services, products, team, FAQ, social links, quotes and legal content. Rebuilding also updates the guide's company knowledge.
- `src/world.js`, `src/walk-scene.js`, `src/player.js`, `src/robot.js`, `src/robot-parts.js`, `src/characters.js`: the store, the visitor's robot and the other two, and the people. `src/schoolz.js`, `src/staffy.js` and `src/cafe.js` are the shops beside it, built from `src/shop-kit.js`.
- `src/advice.js`: the people outside the cafe, in one list: name, job, two tips on business, software or marketing, the line that sends the visitor to the contact page, the topic the form opens with, and where each one stands. Change the words there. `src/talk.js` is the conversation itself. They are made-up neighbors: never write that we did work for one of them, and never a statistic nobody can source.
- `src/drive.js`, `src/flight.js`, `src/solids.js`, `src/routine.js`: the rules for the car and the motorcycle, the jetpack, the roofs and everyone's rounds. No 3D code, so `tests/street.test.mjs` tests them.
- `src/site.js`, `src/store-panels.js`, CSS files: company panels and design.
- `src/concierge.js`: typed/optional-voice chat UI.
- `server/concierge.js`: server prompt, provider call, validation and rate limits.
- `public/`: local models, materials, fonts, brand files and asset licenses. Preserve attribution/license files when redistributing.

The active scene has two nonhuman AI helpers. Mumu and the revised Staffy product are included. Client Feedback contains nine quotes; Aerial Best has been removed.

For frontend development, run `npm run dev` here. To test chat in that development session, run the parent Node server separately with `PUBLIC_ORIGIN=http://127.0.0.1:4317`; Vite forwards `/api` to port3000. Keep the key only in the parent's private backend environment. Rebuild/restart the backend after changing its source.

Source provenance: export of the supplied company's latest website revision, with the hosting integration removed and a portable build added. The company scene/design is retained; browser canonical URLs follow the current hosting origin. No API keys, account login tokens, Git history or former hosting project identity are included.
