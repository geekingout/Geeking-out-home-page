# Scene assets and credits

The full-viewport website is a persistent, real-time walkable 3D scene on every route, drawn directly while photographic surfaces and characters load. No static loading/fallback image is displayed. Company content opens in native dialog panels over the same scene. The current directory and company panels use original animated SVG technology icons. Earlier generated artwork in `public/images/studio/` is retained as archived assets; separate preview artwork supports social sharing. These images are not photographs of real premises.

## People

Twelve adults from Microsoft Rocketbox (https://github.com/microsoft/Microsoft-Rocketbox, MIT License, Copyright (c) 2020 Microsoft; the license is in `public/people/ROCKETBOX-LICENSE.txt`) and fourteen of its motion clips. `scripts/city-assets/pack-people.mjs` turns the original files (about 90 MB a person) into what is in `public/people/`: one mesh on 63 joints with the body and head pictures side by side, hair on cards of its own, a roughness map made from the original specular map, and small versions of the pictures for phones. The clips are trimmed to loops and shared by everyone of the same build. No generated faces and no likeness of an employee.

`src/characters.js` plays the clips and adds what makes them company: blinking, heads and eyes that turn to a visitor, a smile up close, a wave back. Steps are placed by distance walked, so feet never slide. The people in the shops have rounds to make: `ROUTINES` in `src/navigation.js` lists where each one goes and what they do there, and `src/routine.js` walks them. They wait for whoever is in their way and stay put while someone talks to them.

## Front-desk AI companion

Olivia, at the counter, is original project-created geometry in `src/robot.js` (`createHelper`): the same robot as the visitor's, all in brand orange with a cream name tag. She opens the same Claude concierge by click, tap or keyboard, looks at whoever stands in front of her, and uses no human model.

## Photographic surfaces and lighting

Poly Haven CC0 assets: Urban Courtyard HDRI, Brick Wall 001, Wood Floor and Concrete Pavement. Albedo, OpenGL normals and roughness maps are optimized to WebP. Asset URLs and license are recorded in `public/pbr/ASSET-LICENSE.txt`. All are served locally; the rendered site makes no third-party asset requests.

## Other assets

Barlow and Barlow Condensed fonts are hosted locally with their SIL Open Font Licenses. Three.js retains its package license. Environmental geometry and additional surface artwork are project-created. Product interface vignettes are illustrations, not screenshots or performance claims.

## Directory and company-panel illustrations

Three standalone architectural illustrations were generated with the built-in ImageGen tool (not the API/CLI). They match the virtual store's brick, oak, charcoal metal, plants and warm practical lighting, and were used in an earlier design. They are now replaced by animated SVG icons in the current directory and company panels. They are illustrative virtual studios, not photographs of real premises. No employee likenesses are depicted. The live store remains real-time 3D and has no static loading image.

- Workshop original: `../workshop-artwork.png`; responsive site assets: `public/images/studio/workshop-charcoal-{640,960,1536}.webp`.
- Product display original: `../products-artwork.png`; responsive site assets: `public/images/studio/products-charcoal-{640,960,1536}.webp`. Exact prompt is also in `PRODUCT-ARTWORK-PROMPT.md`.
- Collaboration studio original: `../team-studio-artwork.png`; responsive site assets: `public/images/studio/team-studio-charcoal-{640,960,1536}.webp`.
- All three source images are 1536 × 1024. WebP variants are locally optimized, lazy-loaded, and only the suitable resolution is downloaded.
- Exact generation prompts and final file paths are in `ARTWORK-PROMPTS.md`.

The project-workbench diagram, service glyphs, and personal-terminal graphics are original HTML/CSS/SVG artwork in `src/studio.js` and `src/studio.css`. Their signal animation respects reduced-motion preferences. The full-screen store contains project-created integrated station labels, a compact graphite and brushed-steel client-feedback screen, a framed partner badge and a connection fixture in `src/world.js`. Lettering uses local canvas textures; the client-feedback panel preserves the original `QUOTES` content. The former physical directory kiosk and large entry placards were removed. Native link triggers are projected onto their 3D positions by `src/walk-scene.js`; there are no new third-party navigation assets or live social feeds.

## Hovering store guide

The greeter at the door is the same kit in orange and cream. Every robot is built in code from `src/robot-parts.js`: soft moulded shells, a bright open face with a smile, no dark visor, no lens for an eye and no sharp edge. Motion freezes under reduced motion.

The visitor is a robot too (`src/robot.js`, `src/player.js`): the camera follows a few steps behind it, and V looks out of its eyes, where its hands show only to wave or press something. It turns round to wave when a visitor arrives. Its backpack is a jetpack; the flame is a small shader.

The GO car (`src/city/go-car.js`), the GO bike (`src/city/go-bike.js`, hidden in the yard behind East 85th Street) and everything on the roofs, with the landing pad on ours, are original project-created geometry. The motor, the horn, the car door and the jetpack are synthesized in `src/audio.js` like the rest of the sound.

## Final neutral palette artwork revision

The built-in image tool edited all three illustrations to replace hunter-green backgrounds, painted metal, upholstery and software panels with charcoal, graphite and warm gray. Brick, oak, copper, orange accents and naturally green plant leaves were preserved. Current original images are `../workshop-artwork-charcoal.png`, `../products-artwork-charcoal.png`, and `../team-studio-artwork-charcoal.png`. These revisions now supply the responsive site WebP files. Earlier concept PNGs remain available separately. Exact revision instructions are in ARTWORK-PROMPTS.md.

## Supplied partner badge

The user supplied `claude-partner-badge-claude-code.png`. The unmodified original is copied to `public/images/claude-partner-badge.png` and appears in an oak/copper frame in the store and in About Us. Both link to the exact supplied credential: https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh . The artwork retains its original aspect ratio, lettering and colors. No partner tier or additional certification is claimed.

## Animated station icons

The current Services, Products and Team graphics are original inline SVG and CSS in `src/station-icons.js` and `src/station-icons.css`. Services traces a workflow signal, Products animates modular app layers, and Team connects collaboration nodes. They use the site’s orange, peach and dark-ink palette, contain no external imagery or libraries, and stop animating under reduced-motion preferences. The client-feedback interface and physical display also use project-created technical graphics.

## Official brand details

The corner logo reproduces the live https://geekingout.net/ header’s actual HTML typography and proportions, rather than an invented g/ glyph. The original live favicon was copied unchanged to public/brand/favicon.png. IBM Plex Mono 400/500 was obtained from Google Fonts and served locally; its SIL Open Font License is public/fonts/IBMPlexMono-OFL.txt. The store fascia, hanging sign and interior counter retain the earlier condensed g/ wordmark artwork, independently of the corrected website corner logo. The supplied Claude partner image remains unmodified.

## In-store arcade cabinets

The two physical cabinets, button controls, marquee and Breakout/Invaders screen illustrations are original project-created geometry and canvas textures in `src/world.js`. They link to the existing four-game arcade panel. No external arcade artwork, game ROMs, downloads, or new libraries are used. Their shared footprint dimensions and walkable destination are maintained in `src/navigation.js`.

## The city (2026-12-21)

Six blocks around the store (two streets, three avenues, a park and a yard at the end of an alley), in `src/city/`: `plan.js` is the map (streets, lots, trees, parked cars, and the obstacles `src/navigation.js` walks around), `buildings.js`, `streets.js`, `trees.js`, `props.js`, `vehicles.js`, `park.js`, `yard.js` and `people.js` draw it, `hide.js` skips what stands behind a row of houses, and `look.js` + `picture.js` hold the light, sky, haze, colour grade and post-processing. Buildings, shopfronts, signals, sedans, SUVs and taxis are project-created geometry; the shop names are invented.

Third-party pieces and their licences are listed in `public/city/CITY-ASSET-LICENSE.txt`: Poly Haven surfaces, skies and street furniture (CC0) and one concept car (CC BY 4.0, Eric Chadwick, Darmstadt Graphics Group; logos removed). The car is also credited under Scene credits in every panel footer; keep that line while the car is in the scene. The scripts that packed the originals are in `scripts/city-assets/`.

## The cafe on the corner (2026-12-23)

`src/cafe.js` is project-created: the front, the room, the giant cup, the menu, Joe the barista (the same robot kit with an apron) and the lost-motorcycle poster (`src/lost-poster.js`). No outside artwork or models were added for it, for the new streets, or for the motorcycle.

## The Schoolz shop next door (2026-12-21)

`src/schoolz.js`. The front is the Schoolz logo built as a building; the mark, colours and Fredoka wordmark follow the Schoolz brand files. Fredoka is served locally with its SIL Open Font License (`public/fonts/Fredoka-OFL.txt`). All copy is schoolz.me's own published copy. No school or client is named, on purpose.

## The Staffy shop on the other side (2026-12-21)

`src/staffy.js`, on the same helpers as Schoolz (`src/shop-kit.js`). The front is the Staffy mark built as a building; the mark, palette and copy are staffy.io's own. The instruments, speakers and tapes are project-created geometry. Archivo, Staffy's typeface, loads from Google Fonts (SIL Open Font License), as Anton, Manrope and JetBrains Mono do on the rest of the site. The App Store is named in words only: Apple's badge artwork is not used.

## Geeking Out's own signs (2026-12-21)

`src/brand.js` holds the GO mark, the palette and the typefaces of geekingout.net for everything drawn on a canvas in the store: the storefront, the hanging seal, the desk, the screens, the robots and the Gohattan banners.
