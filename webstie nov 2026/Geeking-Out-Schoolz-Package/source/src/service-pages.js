// The services hub at /services/ and one landing page per service at
// /services/<slug>/ (2026-12-13). Victor's ask: the services page was text-heavy;
// add motion art, and give each service a page of its own built to catch leads, with
// search-friendly content that helps a buyer decide, and no filler.
//
// Ground rules for the copy below, so it stays true:
// - Facts come from the site's own content: the FAQ answers (quoted whole where a
//   page reuses one), the process, the About page's numbers, the real products and
//   the named testimonials. No invented prices, durations, client names or results.
// - New copy explains the work (how an agent handles a task, what RAG is, when to
//   build or buy) and describes deliverables plainly. Buttons say what happens next.
// - The form is the shared one (web-form.js); a service page only adds checkboxes,
//   a start date and the service name, all written into the description.
import { PHONE_TEL, SERVICES, FAQ, QUOTES, PRODUCTS } from './content.ts';
import { SITE_ORIGIN, SERVICE_ROUTES } from './routes.ts';
import { e, pad, icon, dots, newTab } from './web-chrome.js';
import { contactForm, nextSteps } from './web-form.js';
import { serviceMotion, serviceOrbit, glyph } from './service-motion.js';
import { productShot } from './product-shots.js';

const faq = question => { const item = FAQ.find(f => f.question === question); if (!item) throw new Error(`FAQ not found: ${question}`); return [item.question, item.answer]; };
const quote = name => { const item = QUOTES.find(q => q.name.startsWith(name)); if (!item) throw new Error(`Quote not found: ${name}`); return item; };
const service = tag => SERVICES.find(s => s.tag === tag);

const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const PRICED = 'Quoted per project, not off a rate card: a fixed fee to design and build it, then an optional monthly retainer to keep it running and improving. The full number is in writing before any work starts.';
const DATA = 'It stays yours. Wherever possible we build inside your own accounts and infrastructure, and an assistant only shows people what they can already open.';

/**
 * One entry per service, in content.ts SERVICES order. `tag` ties it to the store,
 * the homepage, the old /services/#tag anchors and its route (routes.ts SERVICE_ROUTES).
 */
export const SERVICE_PAGES = [
  {
    tag: 'agents', name: 'AI agents & automation', tint: '#F3DBC4',
    h1: 'AI agents that take the busywork off your team.',
    lead: 'We build automations and AI agents that read the email, fill in the form, update the CRM and hand your people only the decisions. They connect to the tools you already pay for, and a person approves anything that matters.',
    cta: 'Tell us what to automate',
    art: 'An AI agent reads an email, drafts a reply that waits for a person’s approval, then updates the CRM.',
    tags: ['Inbox and lead follow-up', 'Data entry between tools', 'Human approval built in'],
    problem: 'Our team spends hours copying between email, spreadsheets and the CRM.',
    uses: {
      label: 'Use cases', title: 'Where agents pay off first',
      intro: 'The best first project is a task your team does every day, the same way, and quietly resents.',
      items: [
        ['mail', 'Inbox triage', 'Sort incoming email by what it’s asking for, draft replies for review and route the rest to the right person.'],
        ['lead', 'Lead follow-up', 'Log every new lead from your forms in the CRM and send the first reply while the lead is still warm.'],
        ['invoice', 'Invoices and documents', 'Pull totals, dates and line items out of PDFs and post them to your accounting system.'],
        ['sync', 'Data entry between tools', 'Stop copying between the spreadsheet, the CRM and the ticketing system. The agent keeps them in step.'],
        ['support', 'Customer support', 'Answer the same twenty questions from your own help docs, and pass anything unusual to a person with the context attached.'],
        ['report', 'Weekly reporting', 'Gather the numbers from several systems on a schedule and send a summary people actually read.'],
      ],
    },
    explain: {
      kind: 'flow', label: 'How it works', title: 'What an agent does with a task',
      intro: 'An agent is software that can read, decide and act inside your tools. Every step is visible, and the risky ones wait for a person.',
      items: [
        ['trigger', 'Trigger', 'An email arrives, a form is submitted, a file lands in a folder, or the clock says Monday.'],
        ['sparkle', 'Understand', 'An AI model reads it and works out what kind of task it is and what it needs.'],
        ['plug', 'Act', 'The agent uses your tools the way a person would: the CRM, the inbox, Slack, a spreadsheet.'],
        ['approve', 'Check', 'Rules catch the obvious mistakes. Anything risky, like a message to a customer, waits for approval.'],
        ['list', 'Log', 'Every action is recorded, so you can see what it did and why.'],
      ],
    },
    compare: {
      label: 'Automation or agent?', title: 'The simplest thing that works',
      intro: 'Not every task needs AI, and we’ll say so. Often the answer is plain automation with one AI step where the input is messy.',
      cols: [
        ['Plain automation', 'When the steps never change', ['A form is submitted, a row is added', 'An invoice is paid, a receipt goes out', 'Predictable, inexpensive to run, easy to test']],
        ['An AI agent', 'When the input needs judgment', ['Free-text emails that ask for different things', 'PDFs in a dozen different layouts', 'Requests that need a look-up before the reply']],
      ],
    },
    steps: [
      ['Pick one task', 'We sit with the people who do it and write down every step, exception and system it touches.'],
      ['Build a working slice', 'One path through the task, running on real examples, in front of you early.'],
      ['Widen it', 'Add the exceptions, approvals and logging, and connect the rest of the systems.'],
      ['Run and improve', 'Launch, watch the log and tune it. An optional retainer keeps it current as your business changes.'],
    ],
    get: ['A working automation in your own accounts', 'Approval steps wherever a mistake would be costly', 'A log of every action the agent takes', 'Documentation and a handover', 'Optional monitoring and improvements, month to month'],
    fit: {
      good: ['The task happens daily or weekly, roughly the same way', 'The steps live in software you already use', 'You can say what “done right” looks like'],
      not: ['The task comes up twice a year', 'Every case needs a senior person’s judgment', 'The information only exists on paper (we’d digitize it first)'],
    },
    proof: {
      quote: 'Alexandria Dycus',
      title: 'We run agents in our own products',
      text: 'Sunny, the AI web developer in the CMS behind the sites we build, drafts every change and publishes only when an admin approves it. Cafecito, one of our products, coordinates fleets of AI agents.',
      links: [['/sunny/', 'Meet Sunny'], ['/products/#cafecito', 'See Cafecito']],
    },
    timing: 'A focused automation or a single agent usually takes weeks rather than months, and you see a working slice early.',
    faq: [
      faq("What are 'Automation & Agents' and how can they help me?"),
      faq('Can you work with the tools we already use?'),
      ['What happens when the agent gets something wrong?', 'It’s built expecting that. Anything risky, like a message to a customer or a change to a record, can wait for a person to approve it. Every action is logged, so when something goes wrong you can see why, and we fix the rule rather than the symptom.'],
      faq('Is this going to replace our team?'),
      faq('Which AI models do you use?'),
    ],
    form: { title: 'What would you hand to an agent?', chips: ['Answer support emails', 'Follow up on new leads', 'Process invoices or documents', 'Move data between systems', 'Automate a weekly report'], placeholder: 'The task, the tools it touches, and roughly how often it happens…', submit: 'Send it to the team' },
  },
  {
    tag: 'strategy', name: 'AI audit & strategy sprint', tint: '#ECE2D0',
    h1: 'Find out where AI will actually pay off.',
    lead: 'A paid sprint of two to four weeks. We map how work really moves through your business, score every opportunity by effort against payoff, and hand you a ranked roadmap. It’s yours to build with anyone, including a developer who isn’t us.',
    cta: 'Ask about a sprint',
    art: 'Ideas are plotted on an effort and payoff matrix, and the quick wins become a ranked roadmap.',
    tags: ['Workflow mapping', 'Effort vs. payoff scoring', 'A roadmap you keep'],
    problem: 'We know we should use AI, but not where it would pay off.',
    uses: {
      label: 'Who it’s for', title: 'When a sprint makes sense',
      intro: 'It’s the right first step when the question is “where?”, not “how?”.',
      items: [
        ['target', 'You know you should use AI, but not where', 'Everyone has ideas. Nobody has compared them against how the work actually gets done.'],
        ['film', 'You’ve seen the demos', 'Vendors have shown what their tool can do. Nobody has looked at your workflows first.'],
        ['money', 'You need a number before you commit', 'A budget line needs an estimate you can defend, not a guess from a sales call.'],
        ['shield', 'Your team already uses AI on its own', 'People are pasting work into chat tools. You want a plan and some guardrails.'],
      ],
    },
    explain: {
      kind: 'quadrants', label: 'How we score', title: 'Effort against payoff',
      intro: 'Every opportunity we find is plotted on two questions: how much would it take to build, and what would it return? Where it lands decides what you do with it.',
      items: [
        ['Quick wins', 'Low effort, high payoff', 'Build these first. They pay for and justify the rest.'],
        ['Big bets', 'High effort, high payoff', 'Plan these in milestones, once a quick win has proved the approach.'],
        ['Fill-ins', 'Low effort, low payoff', 'Worth doing when there’s slack, never ahead of a quick win.'],
        ['Money pits', 'High effort, low payoff', 'Skip them. Saying no to these is half the value of the sprint.'],
      ],
    },
    steps: [
      ['Map', 'We interview the people who do the work and follow real tasks from start to finish.'],
      ['Find', 'We list every repetitive step, hand-off and look-up where the time goes.'],
      ['Score', 'Each opportunity is scored by effort against payoff, with its data and privacy questions noted.'],
      ['Roadmap', 'You get a ranked plan: what to build first, what comes next and what to skip.'],
    ],
    get: ['A map of how work moves through your business today', 'Every opportunity we found, scored by effort and payoff', 'A ranked roadmap with a realistic timeline for each item', 'Notes on data, privacy and the tools that fit', 'A roadmap that’s yours, whoever builds it'],
    fit: {
      good: ['You can give us time with the people doing the work', 'You have a decision to make in the coming months', 'You want a plan before a purchase'],
      not: ['You already know exactly what to build (start with a build instead)', 'You only want a single tool recommended'],
    },
    proof: { quote: 'John Vogel' },
    timing: 'Two to four weeks, from the first interview to the roadmap.',
    faq: [
      faq("What happens in an 'AI Audit & Strategy Sprint'?"),
      ['Do we have to build the roadmap with you?', 'No. The sprint is a paid engagement and it stands on its own. The roadmap is yours to take to any developer, including one who isn’t us.'],
      faq('How long before we see something working?'),
      faq('What happens to our data?'),
      faq('Do you only work with big companies?'),
    ],
    form: { title: 'Tell us where you are with AI', chips: ['Find our first AI project', 'See where our team loses time', 'Check whether an idea is worth building', 'Set guardrails for AI use'], placeholder: 'Your team, what it does all day, and what you’ve tried so far…', submit: 'Ask about a sprint' },
  },
  {
    tag: 'rag', name: 'Knowledge assistants (RAG)', tint: '#E7DDC8',
    h1: 'An AI assistant that answers from your own documents.',
    lead: 'Retrieval-augmented generation (RAG) lets an assistant look things up in your policies, manuals, contracts and past tickets before it answers, and show which document each answer came from. It follows the permissions you already have.',
    cta: 'Tell us what it should know',
    art: 'A question is asked, the assistant finds the passage in a document, and answers with two sources cited.',
    tags: ['Answers with sources', 'Respects permissions', 'Your documents, not the internet'],
    problem: 'People can’t find answers buried in our documents.',
    uses: {
      label: 'Use cases', title: 'What teams ask it',
      intro: 'If the answer is written down somewhere and people still ask a colleague, an assistant can help.',
      items: [
        ['book', 'Internal help desk', 'HR, IT and policy questions answered from the handbook, at any hour.'],
        ['support', 'Customer support', 'Answers drafted from your help center and past tickets, with links to the source.'],
        ['briefcase', 'Sales and proposals', 'Find the right case study, spec sheet or contract clause in seconds.'],
        ['compass', 'Onboarding', 'New hires ask the assistant instead of interrupting the busiest person on the team.'],
        ['clipboard', 'Operations manuals', 'Step-by-step procedures, searchable from a phone on site.'],
        ['scale', 'Legal and compliance', 'Find the clause and see its source. A person still makes the call.'],
      ],
    },
    explain: {
      kind: 'flow', label: 'How it works', title: 'An open-book test for AI',
      intro: 'Instead of relying on what it memorized, a RAG system looks up your documents at the moment you ask, then answers from what it found.',
      items: [
        ['plug', 'Connect', 'We connect the sources you choose: shared drives, wikis, help centers, databases.'],
        ['database', 'Index', 'Documents are split into passages and indexed by meaning, not just keywords.'],
        ['search', 'Retrieve', 'A question pulls the most relevant passages, filtered by what the person asking may see.'],
        ['sparkle', 'Answer', 'The model writes an answer from those passages and cites them, so anyone can check.'],
      ],
    },
    compare: {
      label: 'Why not a general chatbot?', title: 'Your knowledge, not the internet’s', intro: '',
      cols: [
        ['A general chatbot', 'Answers from its training', ['Answers from what it learned on the internet', 'Can’t see your documents, or sees all of them', 'No way to check where an answer came from', 'Knows nothing about last week’s policy change']],
        ['Your knowledge assistant', 'Answers from your documents', ['Answers from the sources you chose', 'Shows each person only what they can already open', 'Every answer cites its sources', 'Picks up changes when your documents change, with no retraining']],
      ],
    },
    steps: [
      ['Choose the sources', 'We start with one well-used source and the questions people really ask about it.'],
      ['Build and test', 'A working assistant, tested against real questions before anyone relies on it.'],
      ['Connect permissions', 'Access mirrors what people can open today, in the systems you already use.'],
      ['Launch and widen', 'Roll out to one team, see what it can’t answer, fill the gaps, then add sources.'],
    ],
    get: ['An assistant where your team works: a web page, a chat tool or inside your own app', 'Answers that link to their sources', 'Permissions that mirror your own systems', 'A list of questions it couldn’t answer, so gaps get filled', 'Hosted in your own accounts wherever possible'],
    fit: {
      good: ['The answers exist in your documents but are hard to find', 'The same questions get asked again and again', 'Your documents are reasonably up to date'],
      not: ['The knowledge only exists in people’s heads (yet)', 'You need decisions made, not information found'],
    },
    proof: {
      title: 'Try one now',
      text: 'Olivia, the guide on this site, answers questions about our services, products and process from our own content. Ask her anything about how we work.',
      links: [['/concierge/', 'Ask Olivia']],
    },
    timing: 'It depends on how many sources you have and how tidy they are. We start with one source and a working assistant early, then widen it.',
    faq: [
      ['What is RAG, in plain English?', 'It’s like giving an AI an open-book test. Instead of relying on what it memorized, the system looks up information in your own documents or database at the moment you ask, then answers from what it found. That keeps answers accurate, current and based on your knowledge rather than the internet’s.'],
      ['How is RAG different from training a model on our data?', 'Training, or fine-tuning, bakes knowledge into the model itself: slow to update, and it can’t show where an answer came from. RAG leaves your documents where they are and looks things up when a question is asked, so changes show up quickly and every answer can cite its source. For most business knowledge, RAG is the cheaper and safer choice.'],
      faq('What happens to our data?'),
      ['How do we know the answers are right?', 'Each answer links to the passages it used, so anyone can check it. Before launch we test the assistant against real questions your team asks, and we keep a list of what it couldn’t answer so the gaps get filled.'],
      faq('Which AI models do you use?'),
    ],
    form: { title: 'What should your assistant know?', chips: ['Staff questions from our handbook', 'Support answers from our help center', 'Search our contracts and proposals', 'Make our manuals searchable'], placeholder: 'Where your documents live, who would use the assistant, and the questions they ask most…', submit: 'Send it to the team' },
  },
  {
    tag: 'build', name: 'Custom software development', tint: '#F6C9A7',
    h1: 'Custom software, built around how you work.',
    lead: 'Web platforms, internal tools and iOS and Android apps, designed and built by our in-house team in New York City. Since 2007 we’ve launched more than 500 websites, 100 web applications and 60 mobile apps.',
    cta: 'Tell us what you need built',
    art: 'Code is written, a website and a mobile app take shape, tests pass and the build is deployed.',
    tags: ['Web platforms and portals', 'iOS and Android apps', 'Dashboards and CRMs'],
    problem: 'No off-the-shelf tool fits how we work.',
    stats: [['500+', 'Websites launched'], ['100+', 'Web applications built'], ['60+', 'Mobile apps shipped'], ['3M+', 'Active users across our apps']],
    uses: {
      label: 'What we build', title: 'Software that fits the work',
      intro: 'From a single internal tool to a platform with thousands of users, designed, built and supported by the same team.',
      items: [
        ['layout', 'Web platforms and portals', 'Customer portals, booking systems and multi-tenant SaaS, built to grow.'],
        ['dashboard', 'Internal tools and dashboards', 'The admin panel or report your off-the-shelf tools can’t give you.'],
        ['phone', 'iOS and Android apps', 'Apps on the App Store and Google Play, with the website and admin to match.'],
        ['users', 'CRMs and sales pipelines', 'Lead management shaped around your sales process, with your old data migrated in.'],
        ['plug', 'Integrations and APIs', 'Connect the systems you already have, so data moves on its own.'],
        ['globe', 'Websites your team can run', 'Fast, accessible sites on a CMS your staff can update, with Sunny built in.'],
      ],
    },
    explain: {
      kind: 'compare', label: 'Build or buy?', title: 'Off the shelf, or custom?',
      intro: 'We would rather tell you to buy something than build what already exists.',
      cols: [
        ['Buy off the shelf when', 'Someone has already solved it', ['A mainstream tool does most of what you need', 'The process is standard: payroll, email, accounting', 'You need it next week, not next quarter']],
        ['Build custom when', 'The software is part of how you work', ['It’s how you compete, or how you serve customers', 'You pay for five tools to do one job', 'Your workflow doesn’t fit anyone’s boxes']],
      ],
      note: 'Often the answer is both: keep the tools you have, and build the piece that connects them.',
    },
    steps: [
      ['Specify', 'Specifications and planning: what it must do, for whom, and what “done” means.'],
      ['Prototype', 'Designs, wireframes and a clickable prototype to put in front of real users.'],
      ['Estimate', 'A written estimate and timeline before any build work starts.'],
      ['Build and launch', 'Development in milestones you can test, then deployment, monitoring and maintenance.'],
    ],
    get: ['Designs and a clickable prototype before the build', 'The full price and timeline in writing', 'Milestones you can see and test as they land', 'Deployment and monitoring after launch', 'An optional retainer to keep improving it'],
    fit: {
      good: ['You know the problem, even if not the solution', 'Someone on your side can make decisions quickly', 'You plan to use and improve it for years'],
      not: ['A template or an off-the-shelf tool would do the job', 'Nobody on your side has time to review the work'],
    },
    proof: { quote: 'Conor Briody', products: ['SCHOOLZ'], text: 'Schoolz is our own platform: a school’s website, its own branded mobile app and a CMS the office staff can run, fully managed for them.' },
    timing: 'Larger platforms take longer and are broken into milestones, so you see progress throughout. The estimate and timeline come in writing before the build starts.',
    faq: [
      faq('How much does a project cost?'),
      faq('How long before we see something working?'),
      faq('Can you work with the tools we already use?'),
      ['Do you build mobile apps for iOS and Android?', 'Yes. We’ve shipped more than 60 mobile apps, including the branded school apps on the App Store and Google Play that run on our Schoolz platform.'],
      faq('Do you only work with big companies?'),
    ],
    form: { title: 'What are you looking to build?', chips: ['A web platform or portal', 'An internal tool or dashboard', 'An iOS or Android app', 'A CRM', 'A new website', 'Connect our systems'], placeholder: 'Who will use it, what it needs to do, and anything you use today…', submit: 'Send it to the team' },
  },
  {
    tag: 'video', name: 'Video production', tint: '#E7DDC8',
    h1: 'Video people watch, produced faster with AI.',
    lead: 'Explainers, interviews, product demos, tutorials and social cuts. We shoot on location with cameras, lights and sound, and use AI to speed up the slow parts: scripts, voiceovers, captions and the first edit.',
    cta: 'Tell us about your video',
    art: 'An interview is recorded, clips are placed on a timeline, captions are added and the video is exported widescreen, vertical and square.',
    tags: ['Explainers and interviews', 'Social cuts with captions', 'AI-assisted editing'],
    problem: 'We need people to understand what we do, fast.',
    uses: {
      label: 'What we make', title: 'Video with a job to do',
      intro: 'Every video starts with where it will be watched and what the viewer should do next.',
      items: [
        ['film', 'Explainers and product demos', 'Show how your product or service works, short enough to watch to the end.'],
        ['mic', 'Interviews and testimonials', 'Lights, microphones and a calm setup, so people come across as themselves.'],
        ['school', 'Events and on-site shoots', 'Offices, campuses and classrooms: we bring the kit to you.'],
        ['vertical', 'Social cuts', 'Vertical and square versions of every video, captioned for sound-off viewing.'],
        ['shapes', 'Animation and motion graphics', 'Titles, diagrams and animated explainers when there’s nothing to film.'],
        ['screen', 'Tutorials and walkthroughs', 'Screen recordings with voiceover for onboarding, training and support.'],
      ],
    },
    explain: {
      kind: 'compare', label: 'Where AI fits', title: 'AI does the slow parts. People do the story.',
      intro: 'AI makes production faster. It doesn’t decide what your video should say.',
      cols: [
        ['Where AI helps', 'Faster, and in more versions', ['First drafts of scripts and outlines', 'Voiceovers, and versions in other languages', 'Captions and transcripts', 'Finding the best takes for a first cut', 'Cleaning up audio']],
        ['Where people stay in charge', 'The parts that make it yours', ['The story, and what to leave out', 'The interview and the shoot', 'The final edit, pacing and taste', 'Approving every script and every cut']],
      ],
    },
    steps: [
      ['Brief and script', 'Who it’s for, where it will play and what it must say. AI helps with the first draft; you approve the script.'],
      ['Shoot or source', 'On location with cameras, lights and sound, or built from screen recordings and animation.'],
      ['Edit', 'A first cut assisted by AI, refined by an editor. You review it and ask for changes.'],
      ['Deliver', 'Every format you need, widescreen, vertical and square, with captions.'],
    ],
    get: ['A script you approve before anything is shot', 'Widescreen, vertical and square versions', 'Captions on every version', 'Finished files, ready to post'],
    proof: {
      title: 'From our archive',
      text: 'Interview setups, classroom shoots and film sets: the photos from years of shoots are on our About page.',
      links: [['/about/#archive', 'See the archive']],
    },
    timing: 'It depends on the shoot and the edit. You get a schedule with the quote, before anything is filmed.',
    faq: [
      ['What can AI actually do in video production?', 'It speeds up the slow parts: drafting scripts, generating voiceovers, creating animations, captioning, and finding usable takes for a first cut. An editor still shapes the story and finishes the cut.'],
      ['Do you shoot on location?', 'Yes. We bring cameras, lights and sound to your office, campus or event. Some videos need no shoot at all: screen recordings and animation work well for tutorials and explainers.'],
      ['What formats will we get?', 'Whatever you’ll post: widescreen for your website and YouTube, vertical for Reels, TikTok and Shorts, and square for feeds, each with captions.'],
      ['How much does a video cost?', 'It depends on scope, so we quote per project rather than off a rate card. You get the full number in writing before any work starts.'],
    ],
    form: { title: 'What’s the video for?', chips: ['A brand or explainer video', 'Customer testimonials', 'Social media cuts', 'Event coverage', 'Tutorial videos'], placeholder: 'Where it will be shown, who it’s for, and any dates to work toward…', submit: 'Send it to the team' },
  },
  {
    tag: 'launch', name: 'AI product development', tint: '#F3DBC4',
    h1: 'From an AI idea to a product people use.',
    lead: 'We help founders and teams design, build and launch software with AI at its core, from new SaaS platforms to internal tools. We build and run products of our own, so we know the parts a demo skips.',
    cta: 'Tell us about your idea',
    art: 'An idea becomes a sketch, then a prototype, then a finished AI product that goes live and gains users.',
    tags: ['Prototype to MVP', 'Usage costs planned in', 'Web, iOS and Android'],
    problem: 'We have an idea for an AI product.',
    uses: {
      label: 'What we build together', title: 'AI at the core, not bolted on',
      intro: 'A new product, or AI added to one you already run.',
      items: [
        ['launch', 'A new SaaS product', 'A platform you sell to your customers, with AI doing the heavy lifting.'],
        ['sparkle', 'An AI feature for your app', 'Search, summaries, drafting or an assistant, added to software you already run.'],
        ['dashboard', 'An internal AI tool', 'A tool that boosts your team’s productivity and stays inside your systems.'],
        ['phone', 'A mobile-first product', 'iOS and Android apps with AI built in, plus the web app and admin behind them.'],
      ],
    },
    explain: {
      kind: 'cards', label: 'Built in from day one', title: 'What AI demos skip',
      intro: 'A demo shows the model working once. A product has to work every day, for every user, at a cost that makes sense.',
      items: [
        ['gauge', 'Cost per user', 'Every AI request costs money. We model it early and cap usage, so growth doesn’t eat the margin.'],
        ['swap', 'Swappable models', 'This field moves quickly. Built so the model can be swapped later, you’re never locked into today’s best option.'],
        ['shield', 'Guardrails', 'Clear limits on what the AI may do, and a person approving the actions that matter.'],
        ['flask', 'Evaluations', 'A test set of real requests, rerun on every change, so quality doesn’t quietly drift.'],
        ['lock', 'Privacy', 'Decided up front: where user data lives, who can reach it and what is sent to a model.'],
      ],
    },
    steps: [
      ['Validate', 'Who it’s for, the one job it does, and what each user will cost to serve.'],
      ['Prototype', 'A clickable design and a working AI core, in front of real users early.'],
      ['Build the MVP', 'Accounts, the product itself and an admin panel: the smallest version people can really use.'],
      ['Launch and learn', 'Deploy, monitor and improve, on the web and in the App Store and Google Play if you need them.'],
    ],
    get: ['A validated scope and a cost-per-user estimate', 'A clickable prototype and a working AI core', 'An MVP you can put in front of customers', 'Monitoring and evaluations from launch day', 'An optional retainer for what comes next'],
    proof: { products: ['LOOMINO.AI', 'KABONZO', 'STAFFY.IO'], title: 'Products we build and run', text: 'Loomino.ai turns plain-English requests into code changes. Kabonzo turns any lesson into a classroom game. Staffy is a shared music studio on iOS, with AI for a fresh beat.' },
    timing: 'A working prototype comes first. The MVP follows in milestones you can test.',
    faq: [
      faq("What kind of 'AI Products' can you build?"),
      faq('Which AI models do you use?'),
      faq('How much does a project cost?'),
      faq('How long before we see something working?'),
      faq('What happens to our data?'),
    ],
    form: { title: 'What’s your idea?', chips: ['A new SaaS idea', 'An AI feature for our app', 'An internal AI tool', 'Validate an idea first'], placeholder: 'Who it’s for, the problem it solves, and where you are today…', submit: 'Send it to the team' },
  },
  {
    // Game development (2026-12-21, Victor: "add game development and include our game
    // here and the other games as samples"). The samples are all ours, and every fact
    // about them is from their case studies (case-study-content.js) or arcade.js.
    tag: 'games', name: 'Game development', tint: '#F6C9A7',
    h1: 'Games people play, wherever they already are.',
    lead: 'Browser games, 3D worlds and learning games, designed and built by our in-house team in New York City. We make games of our own, too: Gohattan, the 3D city around our studio; Kabonzo’s classroom games; Mumu’s learning games for young children; and the arcade on this site.',
    cta: 'Tell us about your game',
    art: 'A game level appears, a character jumps across platforms collecting coins, the score climbs and the level is cleared.',
    tags: ['3D worlds in the browser', 'Learning and classroom games', 'Web, iOS and Android'],
    problem: 'We want people to play, not just read.',
    samples: {
      label: 'Our games', title: 'Play what we’ve made',
      intro: 'Every game here is ours, built by the team that would build yours. Gohattan and the arcade play right here in your browser.',
      items: [
        { name: 'Gohattan', kind: '3D world · Browser', img: '/images/products/studio-desktop.webp', size: [1280, 800], alt: 'Gohattan by day: the Geeking Out storefront, with Schoolz next door', text: 'Six blocks of New York in 3D around our studio: traffic, passers-by, a park, a cafe, day or night by your clock, and a robot you walk, drive or fly as. It runs on a phone, with no loading screen.', links: [['/studio/', 'Play Gohattan'], ['/products/studio/', 'How we built it']] },
        { name: 'Kabonzo', kind: 'Classroom games · Web', img: '/images/products/kabonzo-desktop.webp', size: [1280, 2134], alt: 'The Kabonzo website', text: 'Eight classroom games, from Quiz Arena to Boss Battle. AI drafts the questions, the teacher approves them, and a whole class can play on one smartboard.', links: [['https://kabonzo.com/', 'kabonzo.com', true], ['/products/kabonzo/', 'Case study']] },
        { name: 'Mumu', kind: 'Learning games · iPhone and iPad', img: '/images/products/mumu-desktop.webp', size: [1280, 1892], alt: 'The Mumu website', text: 'A listening game, flashcards, instruments and drawing for children up to five, in nine languages, with no ads and no accounts.', links: [['https://mumu.schoolz.me/', 'mumu.schoolz.me', true], ['/products/mumu/', 'Case study']] },
        { name: 'The arcade', kind: 'Retro arcade · Browser', img: '/images/services/arcade-desktop.webp', size: [1280, 800], alt: 'The Geeking Out arcade', text: 'Breakout, Snake, Asteroids and Invaders, written from scratch for this site, with keyboard and touch controls.', links: [['/arcade/', 'Play the arcade']] },
      ],
    },
    uses: {
      label: 'What we build', title: 'Games with a job to do',
      intro: 'A game to entertain, to teach or to put your brand in people’s hands, designed and built by the same team.',
      items: [
        ['map', '3D worlds in the browser', 'Spaces people walk through, built with three.js and WebGL and fast enough for a phone, like Gohattan.'],
        ['school', 'Learning and classroom games', 'Games that turn a lesson into play, with the teacher in charge of every question, like Kabonzo.'],
        ['game', 'Arcade and casual games', 'Quick games for a website or a campaign, with keyboard and touch controls.'],
        ['phone', 'Games for iOS and Android', 'Apps for the App Store and Google Play. Mumu’s learning games are on iPhone and iPad.'],
        ['sparkle', 'AI inside the game', 'Questions, characters or levels drafted by AI, checked by rules and a person before players see them.'],
        ['star', 'Brand experiences', 'A playable world for a product, an event or a campaign: something people remember and share.'],
      ],
    },
    explain: {
      kind: 'cards', label: 'Built in from day one', title: 'What makes a web game feel good',
      intro: 'Most of the work in a good game is the part players never notice.',
      items: [
        ['gauge', 'Frame rate first', 'A steady frame rate on an ordinary phone matters more than detail. Gohattan lowers its own quality when a device struggles, and never flickers back.'],
        ['clock', 'No long loading screens', 'Players see something at once and the rest fills in, so nobody leaves before the game starts.'],
        ['users', 'Controls for everyone', 'Keyboard, mouse and touch, plus a guided mode, explained on screen for people who don’t play games.'],
        ['shield', 'Fair scoring', 'When scores matter, the server checks the answers. In Kabonzo, students’ devices never see the answer key.'],
        ['lock', 'Privacy for young players', 'Games for children need no ads, no tracking and no child accounts. Mumu has none of them.'],
      ],
    },
    steps: [
      ['Concept', 'Who plays, where they play, and what makes it fun or worth learning from.'],
      ['Prototype', 'A playable prototype early, rough but fun, in front of real players.'],
      ['Build', 'Art, levels, sound and code in milestones you can play as they land.'],
      ['Launch and tune', 'Release on the web or in the app stores, then tune it with what players actually do.'],
    ],
    get: ['A playable prototype before the full build', 'The full price and timeline in writing', 'Builds you can play at every milestone', 'Web, iOS and Android releases as you need them', 'An optional retainer for new levels and updates'],
    fit: {
      good: ['You know who will play, and where', 'You want people to come back, not just look once', 'Someone on your side can play-test the builds'],
      not: ['A short video or a simple page would say it just as well', 'You need a console title with a large art department'],
    },
    timing: 'A playable prototype comes first, so you can feel the game early. The full build follows in milestones, with the timeline in writing before it starts.',
    faq: [
      ['What kinds of games do you build?', 'Browser games, 3D worlds people walk through, learning and classroom games, and games for iPhone, iPad and Android. Every sample on this page is ours: Gohattan, Kabonzo, Mumu and the arcade.'],
      ['Will it run on a phone?', 'That’s where we start. Gohattan, our 3D city, runs in a phone’s browser with a thumb joystick, lowers its own quality when a device can’t keep up, and idles at 30 frames a second to save battery.'],
      ['Can you build an educational game?', 'Yes. Kabonzo turns any lesson into eight classroom games, and Mumu’s apps teach first words, music and drawing to young children. Teachers and parents stay in charge of what players see.'],
      faq('How much does a project cost?'),
      faq('How long before we see something working?'),
    ],
    form: { title: 'What game do you have in mind?', chips: ['A browser game', 'A 3D world or experience', 'A learning or classroom game', 'A mobile game', 'A game for a campaign or event'], placeholder: 'Who will play it, where, and what they should feel or learn…', submit: 'Send it to the team' },
  },
];

const ROUTE = Object.fromEntries(SERVICE_ROUTES.map(r => [r.tag, r]));
export const servicePath = tag => `/services/${ROUTE[tag].slug}/`;

const json = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const ORG = { '@type': 'Organization', name: 'Geeking Out, LLC', url: `${SITE_ORIGIN}/`, telephone: '+16468834335', email: 'geek@geekingout.net', address: { '@type': 'PostalAddress', addressLocality: 'New York', addressRegion: 'NY', addressCountry: 'US' } };
const check = glyph('check', 20);
const arrow = icon.right;

// ── The hub: /services/ ────────────────────────────────────
export function servicesHubHead({ label, title, lead }) {
  return `<section class="pg-head sv-hub-head lp-dots" aria-labelledby="pg-title"><div class="lp-wrap sv-hub-grid"><div><span class="lp-label">${e(label)}</span><h1 id="pg-title">${title.split('<br>').map(dots).join(' <br>')}</h1><p class="pg-lead">${e(lead)}</p><div class="pg-head-actions"><a class="lp-btn" href="#services-list">See all ${COUNT[SERVICE_PAGES.length] || SERVICE_PAGES.length} services${icon.down}</a><a class="sv-call" href="${servicePath('strategy')}">Not sure? Start with an AI audit${arrow}</a></div></div><div class="sv-hub-art">${serviceOrbit(SERVICE_PAGES.map(sp => sp.tag))}</div></div></section>`;
}

export function servicesHub() {
  const cards = SERVICE_PAGES.map((sp, i) => {
    const s = service(sp.tag);
    return `<li class="sv-card" id="${e(sp.tag)}"><div class="sv-card-art" style="--tint:${sp.tint}">${serviceMotion(sp.tag)}</div><div class="sv-card-body"><span class="lp-num">${pad(i + 1)} / ${pad(SERVICE_PAGES.length)}</span><h2><a href="${servicePath(sp.tag)}">${e(s.title)}</a></h2><p>${e(s.description)}</p><ul class="sv-tags">${sp.tags.map(t => `<li>${e(t)}</li>`).join('')}</ul><span class="sv-card-more" aria-hidden="true">Explore ${e(sp.name)}${arrow}</span></div></li>`;
  }).join('');
  const rows = SERVICE_PAGES.map(sp => `<li><a href="${servicePath(sp.tag)}"><span class="sv-row-icon">${glyph(sp.tag)}</span><span class="sv-row-copy"><span class="sv-row-problem">“${e(sp.problem)}”</span><span class="sv-row-answer">${e(sp.name)}</span></span>${icon.out(20, '#A83A08')}</a></li>`).join('');
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Geeking Out services', itemListElement: SERVICE_PAGES.map((sp, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_ORIGIN}${servicePath(sp.tag)}`, name: service(sp.tag).title })) };
  return `<section class="lp-section" id="services-list" aria-label="Our services"><div class="lp-wrap"><ul class="sv-grid">${cards}</ul></div></section>
<section class="lp-section" aria-labelledby="sv-problem-title"><div class="lp-wrap"><div class="lp-panel"><div class="lp-panel-side"><div class="lp-heading"><span class="lp-label">Start from the problem</span><h2 id="sv-problem-title">Which one do I need?</h2></div><div class="lp-note"><span aria-hidden="true"></span><div><p>Not sure where to start? Tell us the task that eats your week, and we’ll show you how AI can take it off your plate.</p><a class="lp-more" href="/contact/">Tell us about it${icon.out()}</a></div></div></div><ul class="lp-rows sv-rows">${rows}</ul></div></div></section>
${facts('Every engagement', 'How we work with you', 'For a focused automation or a single agent, usually weeks rather than months. Larger platforms are broken into milestones, so you see progress throughout.')}
${json(list)}`;
}

// The three questions every buyer asks: price, time, data. Answers are the FAQ's.
function facts(label, title, timing) {
  const cards = [['money', 'How it’s priced', PRICED], ['clock', 'How long it takes', timing], ['lock', 'Where your data lives', DATA]];
  return `<section class="lp-section" aria-labelledby="sv-facts-title"><div class="lp-wrap"><div class="lp-section-head"><div class="lp-heading"><span class="lp-label">${e(label)}</span><h2 id="sv-facts-title">${e(title)}</h2></div><a class="lp-more" href="/process/">See how a project runs${icon.out()}</a></div><ul class="sv-facts">${cards.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
}

// ── One service's page ─────────────────────────────────────
export function serviceHead(sp) {
  const i = SERVICE_PAGES.indexOf(sp);
  const trust = ['An in-house team in New York City since 2007', 'Claude Code Partner', 'The full price in writing before work starts'];
  const stats = sp.stats ? `<dl class="sv-stats">${sp.stats.map(([v, l]) => `<div><dt>${e(l)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>` : '';
  return `<section class="sv-hero lp-dots" aria-labelledby="pg-title"><div class="lp-wrap">
<nav class="sv-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/services/">Services</a></li><li><span aria-current="page">${e(sp.name)}</span></li></ol></nav>
<div class="sv-hero-grid"><div class="sv-hero-copy"><span class="lp-label">Service ${pad(i + 1)} · ${e(service(sp.tag).title)}</span><h1 id="pg-title">${dots(sp.h1)}</h1><p class="pg-lead">${e(sp.lead)}</p><div class="sv-hero-actions"><a class="lp-btn" href="#start">${e(sp.cta)}${icon.down}</a><a class="sv-call" href="${PHONE_TEL}">Or call 646-883-4335</a></div><ul class="sv-trust">${trust.map(t => `<li>${check}${e(t)}</li>`).join('')}</ul></div>
<div class="sv-hero-art" style="--tint:${sp.tint}">${serviceMotion(sp.tag, sp.art)}</div></div>${stats}
</div></section>`;
}

const sectionHead = (id, label, title, intro = '') => `<div class="lp-section-head"><div class="lp-heading"><span class="lp-label">${e(label)}</span><h2 id="${id}">${e(title)}</h2></div>${intro ? `<p class="pg-head-note">${e(intro)}</p>` : ''}</div>`;

function explainBlock(x, id) {
  const head = sectionHead(id, x.label, x.title, x.intro);
  if (x.kind === 'flow') return `${head}<ol class="sv-flow">${x.items.map(([ic, t, d], i) => `<li><span class="sv-flow-icon">${glyph(ic, 26)}</span><span class="lp-num">${pad(i + 1)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol>`;
  if (x.kind === 'quadrants') return `${head}<div class="sv-matrix"><span class="sv-axis sv-axis--y" aria-hidden="true">Payoff →</span><ul class="sv-quads">${x.items.map(([t, sub, d], i) => `<li class="sv-quad${i === 0 ? ' is-best' : ''}"><span class="lp-label">${e(sub)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul><span class="sv-axis sv-axis--x" aria-hidden="true">Effort →</span></div>`;
  if (x.kind === 'cards') return `${head}<ul class="sv-uses sv-uses--five">${x.items.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul>`;
  return `${head}${compareCols(x)}`;
}
const compareCols = x => `<div class="sv-compare">${x.cols.map(([t, sub, items], i) => `<div class="sv-col${i === 1 ? ' sv-col--ink' : ''}"><span class="lp-label">${e(sub)}</span><h3>${e(t)}</h3><ul>${items.map(item => `<li>${i === 1 ? check : glyph('list', 20)}<span>${e(item)}</span></li>`).join('')}</ul></div>`).join('')}</div>${x.note ? `<p class="sv-compare-note">${e(x.note)}</p>` : ''}`;

function proofBlock(sp) {
  const p = sp.proof;
  if (!p) return '';
  const q = p.quote ? quote(p.quote) : null;
  const shots = (p.products || []).map(name => {
    const product = PRODUCTS.find(item => item.name === name), shot = productShot(name);
    if (!product || !shot) return '';
    const anchor = product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `<a class="sv-shot" href="/products/#${anchor}"><span class="pg-shot"><span class="lp-browser-bar" aria-hidden="true"><i></i><i></i><i></i><b>${e(product.domain)}</b></span><img src="${e(shot.desktop)}" width="${shot.desktopSize[0]}" height="${shot.desktopSize[1]}" alt="The ${e(product.name)} website" loading="lazy" decoding="async"></span><span class="sv-shot-name">${e(product.outcome)}</span></a>`;
  }).join('');
  const links = (p.links || []).map(([href, label, ext]) => `<a class="lp-more" href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${e(label)}${ext ? newTab : ''}${icon.out()}</a>`).join('');
  const story = p.title || p.text ? `<div class="sv-proof-copy"><span class="lp-label">Proof, not promises</span>${p.title ? `<h2 id="sv-proof-title">${e(p.title)}</h2>` : '<h2 id="sv-proof-title" class="lp-sr">Our work</h2>'}${p.text ? `<p>${e(p.text)}</p>` : ''}${links ? `<div class="pg-inline-links">${links}</div>` : ''}</div>` : '<h2 id="sv-proof-title" class="lp-sr">What a client says</h2>';
  const quoteBlock = q ? `<figure class="pg-quote sv-quote"><span class="pg-quote-mark" aria-hidden="true">“</span><blockquote><p>${e(q.text)}</p></blockquote><figcaption><strong>${e(q.name)}</strong><span>${e(q.org)}</span></figcaption></figure>` : '';
  return `<section class="lp-section" aria-labelledby="sv-proof-title"><div class="lp-wrap"><div class="sv-proof${shots ? ' sv-proof--shots' : ''}">${story}${shots ? `<div class="sv-shots">${shots}</div>` : ''}${quoteBlock}</div></div></section>`;
}

// A service's own work, playable or visitable (2026-12-21, the games page first): a
// card per sample with its picture, a line and its links. Pictures are ours, local.
function samplesBlock(sp) {
  const x = sp.samples;
  if (!x) return '';
  const cards = x.items.map(item => {
    const links = item.links.map(([href, label, ext]) => `<a class="lp-more" href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${e(label)}${ext ? newTab : ''}${icon.out()}</a>`).join('');
    return `<li class="sv-sample"><a class="sv-sample-shot" href="${e(item.links[0][0])}"${item.links[0][2] ? ' target="_blank" rel="noopener noreferrer"' : ''} tabindex="-1" aria-hidden="true"><img src="${e(item.img)}" width="${item.size[0]}" height="${item.size[1]}" alt="" loading="lazy" decoding="async"></a><div class="sv-sample-body"><span class="lp-label">${e(item.kind)}</span><h3>${e(item.name)}</h3><p>${e(item.text)}</p><div class="pg-inline-links">${links}</div></div></li>`;
  }).join('');
  return `<section class="lp-section" id="samples" aria-labelledby="sv-samples-title"><div class="lp-wrap">${sectionHead('sv-samples-title', x.label, x.title, x.intro)}<ul class="sv-samples">${cards}</ul></div></section>`;
}

export function servicePage(sp) {
  const s = service(sp.tag), url = `${SITE_ORIGIN}${servicePath(sp.tag)}`;
  const uses = `<section class="lp-section" aria-labelledby="sv-uses-title"><div class="lp-wrap">${sectionHead('sv-uses-title', sp.uses.label, sp.uses.title, sp.uses.intro)}<ul class="sv-uses${sp.uses.items.length === 4 ? ' sv-uses--four' : ''}">${sp.uses.items.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
  const explain = `<section class="lp-section" aria-labelledby="sv-explain-title"><div class="lp-wrap">${explainBlock(sp.explain, 'sv-explain-title')}</div></section>`;
  const compare = sp.compare ? `<section class="lp-section" aria-labelledby="sv-compare-title"><div class="lp-wrap">${sectionHead('sv-compare-title', sp.compare.label, sp.compare.title, sp.compare.intro)}${compareCols(sp.compare)}</div></section>` : '';
  const steps = `<section class="lp-section" aria-labelledby="sv-steps-title"><div class="lp-wrap">${sectionHead('sv-steps-title', 'The process', 'How a project runs')}<ol class="sv-steps">${sp.steps.map(([t, d], n) => `<li><span class="sv-step-num" aria-hidden="true">${pad(n + 1)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol></div></section>`;
  const fit = sp.fit ? `<div class="sv-fit"><h3>A good fit when</h3><ul>${sp.fit.good.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><h3>Probably not yet when</h3><ul class="sv-fit-not">${sp.fit.not.map(t => `<li>${glyph('list', 20)}<span>${e(t)}</span></li>`).join('')}</ul></div>` : '';
  const get = `<section class="lp-section" aria-labelledby="sv-get-title"><div class="lp-wrap"><div class="lp-panel sv-get-panel"><div class="sv-get"><div class="lp-heading"><span class="lp-label">Deliverables</span><h2 id="sv-get-title">What you get</h2></div><ul>${sp.get.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><a class="lp-btn lp-btn--ink" href="#start">${e(sp.cta)}${icon.down}</a></div>${fit}</div></div></section>`;
  const form = `<section class="lp-section sv-start" id="start" aria-labelledby="sv-start-title"><div class="lp-wrap"><div class="sv-start-head"><span class="lp-label">Start here</span><h2 id="sv-start-title">${dots(sp.form.title)}</h2><p class="pg-lead">Pick what fits, add a line or two, and a person on the team will read it.</p></div><div class="pg-contact"><div class="pg-contact-side">${nextSteps()}</div><div class="pg-card pg-form-card">${contactForm({ service: s.title, chips: sp.form.chips, placeholder: sp.form.placeholder, submit: sp.form.submit })}</div></div></div></section>`;
  const faqs = `<section class="lp-section" aria-labelledby="sv-faq-title"><div class="lp-wrap pg-narrow"><div class="lp-heading lp-heading--spaced"><span class="lp-label">Questions & answers</span><h2 id="sv-faq-title">${e(`Questions about ${sp.name}`)}</h2></div><div class="pg-faq">${sp.faq.map(([q, a], n) => `<details><summary><span class="lp-num">${pad(n + 1)}</span><h3>${e(q)}</h3><span class="pg-plus" aria-hidden="true"></span></summary><p>${e(a)}</p></details>`).join('')}</div><p class="pg-aside">More answers on our <a href="/faq/">questions page</a>, or <a href="#start">ask us directly</a>.</p></div></section>`;
  const others = SERVICE_PAGES.filter(other => other !== sp);
  const related = `<section class="lp-section" aria-labelledby="sv-related-title"><div class="lp-wrap">${sectionHead('sv-related-title', 'Also from the studio', 'Related services')}<ul class="sv-related">${others.map(other => `<li><a href="${servicePath(other.tag)}"><span class="sv-uses-icon">${glyph(other.tag)}</span><strong>${e(service(other.tag).title)}</strong><span>${e(service(other.tag).description)}</span>${icon.out(18, '#A83A08')}</a></li>`).join('')}</ul></div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', '@id': `${url}#service`, name: s.title, serviceType: sp.name, description: ROUTE[sp.tag].desc, url, provider: ORG, areaServed: [{ '@type': 'City', name: 'New York' }, { '@type': 'Country', name: 'United States' }] },
      { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Services', '/services/'], [sp.name, servicePath(sp.tag)]].map(([name, path], n) => ({ '@type': 'ListItem', position: n + 1, name, item: `${SITE_ORIGIN}${path}` })) },
      { '@type': 'FAQPage', mainEntity: sp.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return `${samplesBlock(sp)}${uses}${explain}${compare}${steps}${get}${proofBlock(sp)}${facts('Before you ask', 'Price, time and your data', sp.timing)}${form}${faqs}${related}${json(ld)}`;
}

// Shared with the Sunny page (sunny-page.js) and the education page (education-page.js).
export { sectionHead, compareCols, json, ORG, facts, proofBlock };
