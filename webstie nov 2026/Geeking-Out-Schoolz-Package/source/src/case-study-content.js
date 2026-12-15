// The case studies' copy (2026-12-14), one entry per product in content.ts PRODUCTS order.
// Rendered by case-study-pages.js; URLs, titles and descriptions are routes.ts CASE_ROUTES.
//
// Each entry:
// - name      PRODUCTS[].name, which ties it to the product's card, screens and links
// - title     the product's name as written in a sentence
// - h1, lead  the heading band
// - glance    [label, value] facts under the heading
// - challenge the problem, in the product's own framing
// - built     what we built: [icon, title, text] cards (icons from service-motion.js)
// - how       engineering decisions, each with the reason it was made
// - stack     what it runs on
// - status    where it stands today: only things a visitor could check
// - lessons   what we took from it, for the next client
// - service   the services page a similar project starts from, and its band's copy
// - category, os  for the page's SoftwareApplication data
export const CASE_STUDIES = [
  {
    name: 'CAFECITO', title: 'Cafecito', category: 'DeveloperApplication', os: 'Any system with Python 3.10+ and Git',
    h1: 'Landing code from a fleet of AI agents.',
    lead: 'Cafecito is an integration control plane for AI agent fleets: an open-source developer tool that lets several AI coding agents work in one Git repository and land their changes without breaking main.',
    glance: [['Our role', 'Product, research, engineering and release'], ['Platform', 'A command line and an MCP server, on PyPI'], ['Built with', 'Python’s standard library, Git and MCP'], ['License', 'Open source, Apache-2.0']],
    challenge: {
      title: 'Agents write code faster than it can merge',
      text: [
        'When several AI coding agents work in one repository, every change that lands forces the others to rebase and test again. A merge queue admits one change at a time, so a whole fleet lands no faster than a single CI run, and the cost of re-testing grows with every agent you add.',
        'Most of those changes never touch each other. Before building, we mined 1,465 pairs of concurrent pull requests from ten open-source Python projects: 97.4% changed different functions or classes. The rest is where it gets hard, and where we didn’t want a model quietly picking a winner.',
      ],
    },
    built: {
      title: 'A merge path built for agents', intro: 'Any agent that speaks MCP can use it; a person sees what landed and what was handed back.',
      items: [
        ['terminal', 'One command to set up', 'cafecito init finds the test command, writes a checked-in MCP config, installs a commit hook and leaves a note for agents in CLAUDE.md and AGENTS.md. With --ci it adds a GitHub Actions check for commits that skipped it.'],
        ['plug', 'Five tools any agent can call', 'An MCP server with sync, reserve, submit, status and swarm, so an agent can claim work, land it and see what others are doing.'],
        ['lock', 'Reservations, not locks', 'An agent can take a short-lived lease on a function or a file it plans to change, so the others steer around it. Leases expire on their own.'],
        ['branch', 'Tracking by function, not by file', 'In Python, TypeScript, JavaScript and Go, changes are tracked per symbol, so two agents editing different functions in one file land together. Other files are tracked whole.'],
        ['test', 'A test gate on every landing', 'Clean merges included. Results are cached by their inputs, so only affected tests run again, inside a sandbox with the network blocked.'],
        ['sparkle', 'Re-derive, never resolve', 'When two changes really collide, a model rewrites that region from both changes’ stated intent. The rewrite must pass the tests and gets one retry; anything else goes to a person.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'Generating code is cheap. Verifying it is the scarce part, so everything is built around the tests.',
      items: [
        ['Gate every landing, even clean ones', 'Early benchmark runs broke main twice, once through a merge Git considered clean. Since then nothing lands without the tests passing.'],
        ['Rewrite instead of resolve', 'A model never chooses between two versions. It writes a new one from both intents, and the test suite decides whether it lands.'],
        ['Test outside the lock, check inside it', 'A candidate is built and tested without holding the lock, then lands only if main is still the commit it was built on. Otherwise it rebuilds, up to ten times, before a person takes over.'],
        ['No dependencies at all', 'Standard-library Python and Git’s own merge-tree. Built-in scanners stand in for a parser library, and when one is unsure it tracks the whole file instead.'],
        ['Fail closed', 'If the test sandbox isn’t available, the gate fails. Tests never quietly run without isolation.'],
        ['Tell the agents it exists', 'No model has heard of Cafecito, so without a note in the repository agents commit around it. Setup writes that note and a checked-in MCP config.'],
      ],
    },
    stack: ['Python 3.10+ (standard library only)', 'Git merge-tree', 'Model Context Protocol', 'GitHub Actions', 'PyPI'],
    status: {
      title: 'Open source, in alpha',
      items: [
        'Published on PyPI as cafecito, version 0.19.0, marked alpha.',
        'Source on GitHub under the Apache-2.0 license.',
        '22 tagged releases between July 8 and July 30, 2026.',
        'In MergeBench, our own test of 33 agent changes to one repository, 30 landed automatically, 3 went to a person, and main stayed green.',
      ],
    },
    lessons: [
      'Let the tests be the judge. A model’s confidence isn’t evidence; a passing suite is.',
      'Agents need onboarding too. A tool they’ve never heard of only works once the repository tells them to use it.',
    ],
    service: 'agents', cta: 'Running more than one agent?', ctaText: 'We build AI agents and automations that connect to the tools you already use, with a person approving anything that matters.',
  },
  {
    name: 'SCHOOLZ', title: 'Schoolz', category: 'EducationalApplication', os: 'Web, iOS, Android',
    h1: 'One platform for a school’s website, app and CMS.',
    lead: 'A school’s website, its own branded mobile app, and a CMS the office staff can actually run: one platform, fully managed by our team. We designed it, built it from scratch to replace aging WordPress sites, and run it every day.',
    glance: [['Our role', 'Product, design, engineering, hosting and support'], ['Platforms', 'Websites, iOS and Android apps, installable web apps'], ['Built with', 'React, TypeScript, Supabase, Vercel, Capacitor'], ['Who uses it', 'Public and private schools, districts, and a few organizations that aren’t schools']],
    challenge: {
      title: 'Outdated portals the office couldn’t run',
      text: [
        'A school’s website is where families look first, and it is often the hardest thing in the building to update. Most of the schools we work with in New York came from aging WordPress sites and portals: plugins to keep patched, designs copied from one school to the next, and an app, if there was one, that lived somewhere else entirely.',
        'The people who update the site are office staff, not developers. The people who read it are families, mostly on a phone and in many languages. And old school sites are often compromised, so nothing could be carried across as it was: content moves over as text, and every image is uploaded fresh.',
      ],
    },
    built: {
      title: 'A website, an app and a CMS that share one source', intro: 'Everything an office edits in the CMS reaches the website and the school’s own app at once.',
      items: [
        ['globe', 'A website per school', 'Its own design, domain, menu and pages: news, a calendar, staff, photo albums, forms, alerts and an About page. Every block shows only when the school has filled it in.'],
        ['phone', 'The school’s own app', 'An iPhone and Android app built from the same code: a news feed, today’s events, alerts, resources and the school’s forms, with no parent accounts.'],
        ['layout', 'A CMS for the front office', 'Plain editors for every section, a page builder for new pages, a media library and per-school feature switches. No HTML needed.'],
        ['sparkle', 'Sunny, the AI web developer', 'Ask in plain English and Sunny drafts the change as a card. A person approves it before it goes live, and every change has an Undo.'],
        ['clipboard', 'Forms that families can trust', 'Absence notes, registrations and permission slips, with uploads, spam protection and an email to the office. Every submission is kept in the CMS.'],
        ['language', 'Built for every family', 'Built to WCAG 2.1 AA, with a translation bar that puts each school’s own family languages first.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'One codebase serves every school. These are the choices that make that safe.',
      items: [
        ['One codebase, many schools', 'The address a visitor types decides which school loads: a platform path, a subdomain or the school’s own domain. Each school’s look is about fifty design settings applied at load, over one of 22 layouts, so schools look nothing alike with no code written per school.'],
        ['The database is the security boundary', 'There is no application server. The browser talks to the database directly, and row-level security decides who can change what: a school’s admins write only to their own school. Every new table ships with its rules in the same change.'],
        ['One door for parent data', 'Forms carry real student information, so every submission goes through one server endpoint: rate limits, a bot check, validation against the stored form, a scan of each upload’s real bytes, then a spam score. Hard rules reject; a score only flags, so a real registration is never silently deleted.'],
        ['Imported pages run in a sealed frame', 'Pages carried over from an old site are cleaned, then drawn in a sandboxed frame where no script can run. The page builder, by contrast, draws in the site itself, so new pages wear the school’s design and follow a rebrand.'],
        ['AI that proposes, people who decide', 'Sunny’s tools run in the admin’s own signed-in browser, with their permissions and nothing more. Nothing is written until a person clicks Apply, and chats are not stored on our servers.'],
        ['The app is the website, rebuilt for a phone', 'Each school’s app is a native shell around the same code, pinned to that school, with a feed-first home and tabs. A fix reaches every school’s website at once, and every app at its next release.'],
      ],
    },
    stack: ['React 19', 'TypeScript', 'Vite', 'Supabase (Postgres, Auth, Storage)', 'Row-level security', 'Vercel edge functions', 'Capacitor', 'Amazon SES', 'Claude (Sunny)'],
    status: {
      title: 'Live, and growing school by school',
      items: [
        'School websites live on their own domains, most of them New York City public schools.',
        'Schools’ own apps on the App Store and Google Play, plus a Schoolz app where families find their school.',
        'Sunny, the AI web developer, added to the CMS in November 2026 and switched on school by school.',
        'schoolz.me, the platform’s own site, runs on Schoolz too.',
      ],
    },
    lessons: [
      'Build for the person who updates the site, not the one who designed it. Most requests were never design changes; they were a closing, a flyer or a new teacher.',
      'Make the safe path the easy one: security in the database, approval before AI writes anything, and an Undo on every change.',
    ],
    service: 'build', cta: 'Need a platform, not a page?', ctaText: 'We design and build web platforms, internal tools and iOS and Android apps in-house, and keep them running after launch.',
  },
  {
    name: 'LOOMINO.AI', title: 'Loomino.ai', category: 'BusinessApplication', os: 'Web',
    h1: 'Build, edit and deploy with natural language.',
    lead: 'Loomino is an AI-native CMS for agencies that manage many client sites. Ask for a change in plain English, review the section it writes, and publish it to wherever the site lives, including the shared hosting most small-business sites run on.',
    glance: [['Our role', 'Product, design and engineering'], ['Platform', 'Web app'], ['Built with', 'Next.js, React, PocketBase, Gemini and Claude'], ['Status', 'Private beta']],
    challenge: {
      title: 'A three-day wait for a headline tweak',
      text: [
        'For an agency, most client requests are small: a new headline, a changed price, a different photo. Each one still waits in a developer’s queue, and the client waits with it.',
        'Many of those sites also live on shared hosting, cPanel or Plesk, which can’t run a modern app server. So every update meant editing, exporting and uploading files by FTP, by hand.',
      ],
    },
    built: {
      title: 'An agency’s sites, editable by asking', intro: 'Every client site in one place, and every way it needs to go live.',
      items: [
        ['layout', 'Every client site in one dashboard', 'A new site starts with a layout and a home page. The header, footer and styles are shared across its pages.'],
        ['sparkle', 'AI that edits the section in front of it', 'Generate or rewrite a section with Gemini or Claude, using the section’s current content as context and each site’s own provider keys.'],
        ['chat', 'Quick edits by chat', 'Ask for a change and get the new section back, with a choice of Apply & Save, or Apply, Save & Deploy.'],
        ['globe', 'Deploy anywhere', 'Publish a whole site or a single page by FTP or FTPS, to GitHub Pages, or as a static ZIP with links rewritten and media bundled.'],
        ['plug', 'An API with scoped keys', 'Other systems can draft, preview and publish through a REST API, with keys limited to one site and to read, draft or publish.'],
        ['shapes', 'A media library', 'Images are converted to WebP on upload, so pages stay light.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'Built for an agency’s reality: many small sites, varied hosting, and changes that need a way back.',
      items: [
        ['One binary for the backend', 'PocketBase keeps the database, sign-in and files in a single SQLite-backed server that one person can run, with no separate database to manage.'],
        ['Client sites compile to static HTML', 'So any host can serve them, from a CDN to the oldest shared plan.'],
        ['Deployment lives in the CMS', 'No more download, unzip and drag into an FTP client. The CMS tests the connection, then uploads the site or a single page.'],
        ['Cost is a visible choice', 'The model menu reads cheapest, balanced and best, so whoever asks for an edit sees the trade-off before it runs.'],
        ['Keys are never stored raw', 'API keys are kept only as a SHA-256 hash, found by a short prefix and scoped to one site.'],
        ['Publishing backs up first', 'Publishing saves the live page before replacing it, and restoring saves the current state first, so an automated change can always be undone.'],
      ],
    },
    stack: ['Next.js 16', 'React 19', 'PocketBase (SQLite)', 'Tailwind CSS 4', 'Sharp', 'JSZip', 'basic-ftp', 'Octokit', 'Gemini API', 'Claude API'],
    status: {
      title: 'In private beta',
      items: [
        'Built between February and July 2026, and in private beta at loomino.ai.',
        'Two AI providers and six models to choose from, per request.',
        'Three ways to publish: FTP or FTPS, GitHub Pages, or a static ZIP.',
        'Early access by request at loomino.ai.',
      ],
    },
    lessons: [
      'Meet clients where their hosting is. A CMS that deploys only to modern platforms leaves out most small-business sites.',
      'Keep a way back. A backup before every publish is what makes automated edits safe to try.',
    ],
    service: 'launch', cta: 'Building an AI product?', ctaText: 'We help founders and teams design, build and launch software with AI at its core, and we know the parts a demo skips because we run products of our own.',
  },
  {
    name: 'STAFFY.IO', title: 'Staffy', category: 'MultimediaApplication', os: 'iOS 17 or later (iPhone and iPad)',
    h1: 'Different places. Same song.',
    lead: 'Staffy is a shared music studio for musicians on iPhone and iPad. Record an idea, invite other musicians and build the song together, without ever losing the original recording or the exact version each person heard.',
    glance: [['Our role', 'Product, design, iOS and backend engineering'], ['Platform', 'iPhone and iPad, iOS 17 and later'], ['Built with', 'Swift, SwiftUI, Apple’s audio engine, PostgreSQL'], ['Status', 'On the App Store since November 2026']],
    challenge: {
      title: 'A song is rarely finished in one room',
      text: [
        'Musicians start ideas on their phones and finish them with other people, often in other places. To build one song together, everyone needs the same timeline, clear terms for who can change what, and feedback tied to the version they actually heard.',
        'And the recording is the one thing that can’t be made again. A crash, a retry or a bad sync that loses a take loses a moment that won’t happen twice, so protecting it came before every other feature.',
      ],
    },
    built: {
      title: 'A studio built for working together', intro: 'Free to record, collaborate and export, with an optional Pro subscription for deeper tools.',
      items: [
        ['mic', 'Record first, sign up later', 'Recording and importing work with no account and no network. Beat pads with sound kits are there for ideas that start with a groove.'],
        ['layout', 'A studio in your pocket', 'Up to eight tracks: move, trim and split clips, set volume and pan, mute and solo, with ten previous versions kept on the device.'],
        ['users', 'Invitations with clear terms', 'Share privately for listening and review, or for recording and editing parts. The musician accepts the exact terms before joining, and the owner can limit or remove access later.'],
        ['chat', 'Feedback on the moment', 'Notes and voice messages pin to a point in the song and to the version the listener heard, so “the bridge” means the same bridge to everyone.'],
        ['music', 'Pro tools when you need them', 'MIDI instruments and a piano roll, EQ and compression, automation, take comping and project export.'],
        ['sync', 'Your work stays portable', 'Export the original recordings, a WAV mix or every stem, so a song can leave Staffy whenever you want.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'Every choice starts from the same rule: the musician’s original take is never lost or changed.',
      items: [
        ['Save before anything else', 'A draft is written before capture starts, then the audio and a ready marker. If the app quits mid-take, the recorded audio is recovered on relaunch; only an explicit Discard deletes it.'],
        ['Originals never change', 'Edits and format conversion write new files with their own checksums, so the source survives crashes, retries and re-renders.'],
        ['One clock, counted in samples', 'The timeline counts sample frames at 48 kHz, so parts line up identically on every device.'],
        ['A take remembers what it was recorded against', 'Syncing can’t slide a newer backing under an old take, so feedback and overdubs stay tied to what the musician actually heard.'],
        ['Edits are safe to repeat', 'A retried edit counts once and the server’s ordered history is the source of truth. Work survives a dropped connection, and conflicting edits keep both versions.'],
        ['No third-party code in the app', 'The iOS app is Swift and SwiftUI on Apple’s own audio engine and the system’s SQLite, with no third-party packages.'],
      ],
    },
    stack: ['Swift 6', 'SwiftUI', 'AVAudioEngine', 'SQLite', 'StoreKit', 'TypeScript and Node.js', 'PostgreSQL', 'FFmpeg', 'Supabase Auth'],
    status: {
      title: 'On the App Store',
      items: [
        'Staffy: Music Together has been on the App Store for iPhone and iPad since November 6, 2026.',
        'Five releases in its first three weeks; version 1.2 shipped on November 24.',
        'Free to record, collaborate and export, with an optional Pro subscription.',
        'In development: AI backing. A pretrained open model writes a backing track for a 10–30 second section, which the musician previews and keeps as a normal track. Each request reserves its budget before the model runs. It stays off in the public app until it’s ready.',
      ],
    },
    lessons: [
      'Protect the one thing you can’t recreate. Every design decision in Staffy starts from the musician’s original take.',
      'Make every step safe to repeat. Phones lose signal mid-sync; nothing should count twice or go missing.',
    ],
    service: 'build', cta: 'Have an app in mind?', ctaText: 'We design and build iOS and Android apps, web platforms and internal tools in-house in New York City, and keep them running after launch.',
  },
  {
    name: 'KABONZO', title: 'Kabonzo', category: 'EducationalApplication', os: 'Web',
    h1: 'More teaching. Less tinkering.',
    lead: 'Kabonzo uses AI to turn a teacher’s material into custom classroom games. The teacher picks a game and a topic, AI drafts the questions, and the teacher reviews them before anyone plays.',
    glance: [['Our role', 'Product, design, game development and engineering'], ['Platform', 'Web: a smartboard, laptops or phones'], ['Built with', 'React, PixiJS, Supabase and five AI providers'], ['Status', 'Early access, by invitation']],
    challenge: {
      title: 'A good review game takes hours to prepare',
      text: [
        'A game can wake up a review lesson. What stands in the way is the preparation: dozens of questions with plausible wrong answers, at the right grade level, for every topic. Kabonzo’s own line says it plainly: you guide the learning; AI helps with the preparation.',
        'A classroom is also unforgiving software territory. A whole class joins at once, some rooms have only the smartboard, and scoring has to be fair, because students will check.',
      ],
    },
    built: {
      title: 'A classroom arcade teachers can run', intro: 'Built so a teacher stays in charge of every question that reaches students.',
      items: [
        ['game', 'Eight games', 'Quiz Arena, Memory Matrix, Word Scramble, Speed Match, Spin & Solve, Boss Battle, Board Quest and Trivia Grid.'],
        ['sparkle', 'AI drafts, the teacher decides', 'Set the subject, grade, topic and standards framework. AI drafts the questions, and the teacher edits or replaces any of them before class.'],
        ['screen', 'Play the way the room allows', 'On the smartboard with no student devices, live, solo, in teams, or as a Google Classroom assignment.'],
        ['users', 'No student accounts', 'Students join with a short code and a nickname.'],
        ['report', 'Reports and reusable banks', 'Question banks to use again, session reports, and CSV and PDF export.'],
        ['language', 'Six interface languages', 'English, Spanish, French, Chinese, Arabic and Italian.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'AI writes the first draft. Everything after that is checked by rules, by the server and by the teacher.',
      items: [
        ['Model output is untrusted input', 'A question is kept only if it has exactly four unique options and an answer that matches one of them. The server shuffles the options, because models can’t be relied on to randomize.'],
        ['Failover across five providers', 'Gemini, Claude, GPT-4o mini, Llama and Mistral, cheapest first, with a retry on rate limits, so one outage doesn’t stop a lesson. A health check tests each provider on its own, so a dead key shows up instead of hiding behind the next.'],
        ['Fail loudly, never pad', 'If every provider fails, the teacher sees an error. A lesson is never quietly filled with placeholder questions.'],
        ['Cheapest source first', 'Curated question banks first, then a seven-day cache, and only then a model call.'],
        ['Grading is deterministic', 'Answers are checked by exact match on the server, never by a model.'],
        ['Answer keys never reach students', 'Students’ devices load the questions without the answers. Grading runs in an edge function against a separate, server-only answer table.'],
      ],
    },
    stack: ['React 19', 'Vite', 'PixiJS', 'GSAP', 'Howler.js', 'Supabase (Postgres, Realtime, Auth)', 'Deno edge functions', 'Vercel', 'Google Classroom API'],
    status: {
      title: 'In early access',
      items: [
        'Live at kabonzo.com, with teacher sign-up by invitation and an early-access form.',
        'Eight games, playable on a smartboard with no student devices.',
        'Formerly GameONClass; gameonclass.com now leads to kabonzo.com.',
        'Next: hardened live scoring and timers, and support for whole schools.',
      ],
    },
    lessons: [
      'Treat a model like any other untrusted input: check its shape, check its answer, and keep a person in charge of what reaches students.',
      'Grading is the one job a model shouldn’t do. Fairness comes from a rule students can trust.',
    ],
    service: 'launch', cta: 'Have an AI product in mind?', ctaText: 'We help founders and teams design, build and launch software with AI at its core, with costs, guardrails and evaluations planned in from day one.',
  },
  {
    name: 'UESDAD', title: 'UESDAD', category: 'SocialNetworkingApplication', os: 'iOS, Web',
    h1: 'A neighborhood network for Upper East Side dads.',
    lead: 'UESDAD is a community app for fathers on Manhattan’s Upper East Side: a feed for advice and plans, real local events with RSVP, a market for gear and messages between members, on iPhone and the web from one codebase.',
    glance: [['Our role', 'Product, design, engineering and moderation tools'], ['Platforms', 'iPhone and the web'], ['Built with', 'React, TypeScript, Supabase, Capacitor'], ['Neighborhood', 'East of Fifth Avenue, 59th to 96th Street']],
    challenge: {
      title: 'A neighborhood, not a social network',
      text: [
        'The community guidelines put it best: UESDAD is a digital extension of the physical neighborhood. Fathers here swap advice, gear and weekend plans, and that used to be spread across group chats and feeds built for everyone, everywhere.',
        'A local network has its own rules. Posts should be about these blocks, events should be real, private messages should stay private, and moderators need tools that don’t turn into surveillance.',
      ],
    },
    built: {
      title: 'Everything a neighborhood group chat couldn’t do', intro: 'Anyone can look around; posting, RSVPs, messages and deals need an account.',
      items: [
        ['users', 'A feed for the neighborhood', 'Posts with photos, likes, comments and @mentions, with reporting built in.'],
        ['chart', 'The Daily Debate', 'A daily poll where the totals are public and each vote stays secret.'],
        ['calendar', 'Real local events', 'Events come from the NYC Parks feed, filtered to the Upper East Side, and a hand-checked list of venues, refreshed weekly. Members RSVP in the app.'],
        ['money', 'A market for gear', 'Members list what they’re passing on, with a price and a photo, and reach the seller in the app.'],
        ['chat', 'Messages and notifications', 'Direct messages between members, and in-app notifications with a setting for each kind.'],
        ['report', 'Neighborhood news', 'A news tab of local stories, each one linked to where it was reported.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'A small community app with the rules of a much bigger one, enforced where they can’t be skipped.',
      items: [
        ['One codebase, two places', 'The same React app runs on the web and, wrapped with Capacitor, on iPhone. Content lives in the database, so it updates everywhere without waiting on an App Store review.'],
        ['Rules live in the database', 'Row-level security in Postgres: members write only their own rows, suspended accounts can’t post, and profiles are created by a database trigger, so nobody can set their own role.'],
        ['Moderation without a wiretap', 'Admins can read a direct message only after someone reports it. Blanket access to private messages was ruled out in the design.'],
        ['RSVPs that can’t collide', 'Each RSVP is its own row, keyed on the event and the member, so two people tapping at once can’t drop each other.'],
        ['Notifications written by the database', 'Triggers create notifications and the browser can’t insert them, so they can’t be lost when a tab closes, or forged.'],
        ['Facts from named sources', 'Every news story carries its source link, and events come only from real feeds. A small Cloudflare function fetches the one city feed that blocks automated servers, wired to that single address so it can’t become an open proxy.'],
      ],
    },
    stack: ['React 18', 'TypeScript', 'Vite', 'Tailwind CSS', 'Supabase (Postgres, Auth, Realtime, Storage)', 'Capacitor', 'Cloudflare Pages', 'GitHub Actions'],
    status: {
      title: 'On the App Store and the web',
      items: [
        'UESDAD is on the App Store for iPhone, with releases since May 2026; version 1.5.2 shipped in December.',
        'The web app runs from the same code, and uesdad.nyc, the public website, runs on our Schoolz platform.',
        'Free to join, for five Upper East Side zip codes.',
        'Next: member email for activity, event reminders and a weekly digest.',
      ],
    },
    lessons: [
      'Put the rules where they can’t be skipped. When the database enforces who can write what, every app built on it inherits the rules.',
      'Privacy is a design decision. Deciding up front what moderators can’t see made the moderation tools easier to trust.',
    ],
    service: 'build', cta: 'Building a community app?', ctaText: 'We design and build iOS and Android apps, web platforms and internal tools in-house in New York City, and keep them running after launch.',
  },
  {
    name: 'DOG KITCHEN', title: 'Dog Kitchen', category: 'DeveloperApplication', os: 'Web',
    h1: 'Know what to build with.',
    lead: 'Dog Kitchen gathers what developers and teams need when choosing AI models and tools: prices, a leaderboard and benchmarks side by side, two indices of our own, a curated resource index and the day’s news. A pipeline runs every six hours to pull fresh prices and keep a dated snapshot.',
    glance: [['Our role', 'Product, design, data pipeline and engineering'], ['Platform', 'Web'], ['Built with', 'JavaScript, Vite, Firebase, GitHub Actions'], ['Refresh', 'A pipeline run every six hours, one snapshot kept a day']],
    challenge: {
      title: 'Last month’s right model can be this month’s wrong one',
      text: [
        'New models ship constantly and prices change without notice, so the model a team standardized on can quietly become the wrong choice.',
        'The information exists, but it is scattered across provider price pages, leaderboards, papers, package registries and news. Dog Kitchen puts it on one surface, and keeps a dated archive so you can see what changed since you last looked.',
      ],
    },
    built: {
      title: 'One surface for the AI landscape', intro: 'Static pages, a scheduled pipeline, and no account needed to use any of it.',
      items: [
        ['chart', 'AI Pulse', 'A leaderboard, a benchmark comparison, a token-cost tracker with a monthly estimate and a context-window timeline, on one page.'],
        ['gauge', 'Two indices of our own', 'A Cost Efficiency Index, leaderboard score per dollar, and an Open vs. Closed Parity Index.'],
        ['star', 'A watchlist with memory', 'Star up to three models, and the next visit shows what changed since, compared against the archive. It lives in the browser, with no account.'],
        ['book', 'A resource index', 'About 300 tools, courses and references in 11 categories, with fuzzy search, voting and a submission form.'],
        ['report', 'News and what’s trending', 'Six RSS feeds and a news API with duplicates removed, plus trending models, papers, packages and repositories from Hugging Face, arXiv, PyPI, GitHub and Hacker News.'],
        ['sparkle', 'A prompt lab and project planner', 'A prompt generator, a learning hub, and a builder that turns a project idea into a starting plan from templates.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'No servers to run between visits: a scheduled pipeline does the work, and the site is static files.',
      items: [
        ['A pipeline, not a server', 'GitHub Actions runs every six hours: fetch the sources, save a dated snapshot, build and deploy to Firebase Hosting.'],
        ['Save the snapshot before deploying', 'Each run commits its snapshot back to the repository first, so a failed deploy never loses a day of data.'],
        ['Keep every snapshot', 'About 11 KB a day, roughly 4 MB a year. A dated archive is the one thing a newcomer can’t backfill.'],
        ['Never render an empty page', 'When a source fails, the page falls back to built-in data, and if every source fails the last good file is kept.'],
        ['Don’t match models by name', 'Price feeds and leaderboards name models differently, and matching by name mismatches silently, so watchlist entries keep their source in the ID.'],
        ['Load history only when it’s needed', 'The watchlist’s archive is fetched lazily, so a visitor with nothing starred downloads none of it.'],
      ],
    },
    stack: ['JavaScript', 'Vite', 'Firebase Hosting', 'Firestore', 'GitHub Actions', 'OpenRouter API', 'Fuse.js'],
    status: {
      title: 'Live, with more on the way',
      items: [
        'Live at dogkitchen.io: AI Pulse, the news feed, the resource index, the learning hub and the prompt lab.',
        'Dated snapshots kept since July 2026.',
        'Planned: alerts, an API and data exports, with an early-access sign-up on the Pro page.',
      ],
    },
    lessons: [
      'An archive compounds. Every day of saved data is a day nobody can recreate later.',
      'A fallback keeps a page from going blank, and it should say when it’s showing. Data that has stopped updating can look exactly like data that’s current.',
    ],
    service: 'launch', cta: 'Have a data product in mind?', ctaText: 'We help founders and teams design, build and launch software with AI at its core, from new SaaS platforms to internal tools.',
  },
  {
    name: 'MUMU', title: 'Mumu', category: 'EducationalApplication', os: 'iOS 17 or later (iPhone and iPad)',
    h1: 'Their first words. Your family’s languages.',
    lead: 'Mumu is a family of playful learning apps for young children and their grown-ups: first words and listening games in nine languages, music and drawing. No ads, no analytics tools and no child accounts, and nothing a child makes is uploaded.',
    glance: [['Our role', 'Product, design, iOS engineering and audio production'], ['Platforms', 'iPhone and iPad; Words also on Apple Watch and Apple TV'], ['Built with', 'Swift, SwiftUI and StoreKit 2'], ['Made for', 'Ages 0 to 5, with a grown-up nearby']],
    challenge: {
      title: 'First words, in the languages a family speaks',
      text: [
        'Mumu is made for children growing up in multilingual families. A first-words app should speak the family’s languages, and sound right in each of them, down to the shortest word.',
        'An app for toddlers also carries a higher bar for privacy: no advertising, no analytics, no accounts, and a grown-up between the child and anything that costs money or leaves the device.',
      ],
    },
    built: {
      title: 'Small worlds to explore, with a grown-up', intro: 'Every app starts free, and every activity works without a connection.',
      items: [
        ['language', 'Mumu Words', 'Flashcards and Find It, a listening game: 140 illustrated cards in 12 decks, in nine languages, on iPhone, iPad, Apple Watch and Apple TV.'],
        ['heart', 'Family photo cards', 'A grown-up can turn family photos into cards and record their own voice for each one. The photos stay on the device.'],
        ['palette', 'Mumu Drawing', 'Draw, color and keep a gallery, with a finger or an Apple Pencil. Grown-ups decide what gets exported.'],
        ['music', 'Mumu Music', 'Toddler-sized instruments, a Sound Garden and a shelf of Little Songs.'],
        ['lock', 'Grown-ups in charge', 'Purchases sit behind a grown-up question, and the camera and microphone are requested only when a parent makes a card.'],
      ],
    },
    how: {
      title: 'Decisions that shaped it', intro: 'Two jobs mattered most: keep a family’s media private, and make every word sound right.',
      items: [
        ['Only Apple-verified purchases unlock anything', 'Purchases go through a replaceable StoreKit layer: only verified, unrevoked transactions unlock content, Ask to Buy and Family Sharing are handled explicitly, and the logic can be tested without the store.'],
        ['Family media stays on the device', 'One store handles one request at a time, with random filenames, a check that every path stays inside its folder, atomic writes and iOS file protection. Photos are flattened to strip their metadata.'],
        ['Every recording names its language', 'The speech model drifted into the wrong language on short words like “rojo”, so every voice request states its language, and letters are sent as spelled-out names.'],
        ['Check the audio without the answer', 'An offline speech recognizer listens to each clip without being told the expected word, so a wrong noun, a wrong letter or a near-miss in Japanese voicing stays flagged instead of passing. Anything flagged waits for a human listener.'],
        ['No accounts, no server, no third-party code', 'The apps have no accounts and no server of their own, and Mumu Words uses no third-party packages at all.'],
      ],
    },
    stack: ['Swift', 'SwiftUI', 'StoreKit 2', 'watchOS and tvOS', 'Python audio tooling', 'Text-to-speech', 'Whisper (offline screening)'],
    status: {
      title: 'Three apps on the App Store',
      items: [
        'Mumu Words, Mumu Drawing and Mumu Music are on the App Store, free to start.',
        'Mumu Words runs on iPhone, iPad, Apple Watch and Apple TV.',
        'Nine languages: English, Spanish, French, Brazilian Portuguese, German, Italian, Mandarin, Japanese and Korean.',
        'In the works: Mumu Read, with narrated stories and live word highlighting; Mumu Chess; and Mumu Pro, every world in one app.',
      ],
    },
    lessons: [
      'Test for false passes, not just failures. A checker that’s told the right answer will hear it.',
      'For young children, privacy is a feature you can see: no ads, no accounts, and a grown-up at every door.',
    ],
    service: 'build', cta: 'Have an app for families in mind?', ctaText: 'We design and build iOS and Android apps, web platforms and internal tools in-house in New York City, and keep them running after launch.',
  },
];
