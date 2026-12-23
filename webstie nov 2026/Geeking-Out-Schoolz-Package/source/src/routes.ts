/**
 * The site's route table, shared by the app and the build.
 *
 * It lives in its own module for one reason: vite.config.ts writes a real HTML
 * file per route at build time, with that route's title, description and
 * canonical baked into the <head>. If the app and the build kept separate
 * copies of this list they would drift, and the drift would be invisible —
 * a page would quietly ship with the wrong canonical.
 */

export const SITE_ORIGIN = typeof location === 'undefined' ? 'https://geekingout.net' : location.origin;

export type PageDef = {
    key: string;
    path: string;
    /** Present = appears in the header nav and the mobile menu. */
    nav?: string;
    /**
     * A hand-written aside under the nav label. Decorative and hidden from assistive
     * tech, so it never becomes part of the link's accessible name.
     */
    navNote?: string;
    /** <title> for the page. */
    doc: string;
    /** <meta name="description"> for the page. */
    desc: string;
    /** Kept out of the sitemap: thin pages search engines need not rank. */
    noIndex?: boolean;
    /** Overrides the self-canonical, for documents that should not claim one. */
    canonical?: string;
    /** false = a website page only, with no panel copy inside the 3D studio. */
    studio?: false;
};

/**
 * Each service's own landing page (2026-12-13), at /services/<slug>/. The copy lives
 * in service-pages.js; the URL, <title> and description live here with every other
 * route's, so the build, the sitemap and the canonical can't drift from them.
 */
export type ServiceRoute = { tag: string; slug: string; doc: string; desc: string };
export const SERVICE_ROUTES: ServiceRoute[] = [
    {
        tag: 'agents', slug: 'ai-agents-automation',
        doc: 'AI Agents & Workflow Automation in NYC | Geeking Out',
        desc: 'Custom AI agents and workflow automation that sort email, follow up on leads, process invoices and keep your CRM current, with a person approving what matters. NYC.',
    },
    {
        tag: 'strategy', slug: 'ai-strategy-audit',
        doc: 'AI Audit & Strategy Sprint | AI Consulting in NYC | Geeking Out',
        desc: 'A paid two-to-four-week AI audit. We map how work moves through your business, score each AI opportunity by effort and payoff, and hand you a ranked roadmap to keep.',
    },
    {
        tag: 'rag', slug: 'rag-knowledge-assistants',
        doc: 'RAG Systems & AI Knowledge Assistants | Geeking Out NYC',
        desc: 'AI knowledge assistants built with retrieval-augmented generation (RAG): answers from your own documents, with sources, that respect who can see what. Built in NYC.',
    },
    {
        tag: 'build', slug: 'custom-software-development',
        doc: 'Custom Software, Web & App Development in NYC | Geeking Out',
        desc: 'Custom web platforms, internal tools, CRMs and iOS and Android apps, designed and built in-house in New York City since 2007: 500+ websites, 100+ web apps, 60+ mobile apps.',
    },
    {
        tag: 'video', slug: 'ai-video-production',
        doc: 'AI-Enhanced Video Production in NYC | Geeking Out',
        desc: 'Explainers, interviews, product demos, tutorials and social cuts, shot on location in NYC and edited faster with AI: scripts, voiceovers, captions and the first cut.',
    },
    {
        tag: 'launch', slug: 'ai-product-development',
        doc: 'AI Product Development & SaaS MVPs | Geeking Out NYC',
        desc: 'Turn an AI product idea into a launched SaaS or internal tool: validation, prototype, MVP and launch, with usage costs, guardrails and evaluations planned in from day one.',
    },
    {
        tag: 'games', slug: 'game-development',
        doc: 'Game Development: Browser, 3D & Learning Games | Geeking Out',
        desc: 'Browser, 3D and learning games built in-house in NYC. Play our own: Gohattan, a 3D city; Kabonzo’s classroom games; Mumu’s games for kids; and a retro arcade.',
    },
];

/**
 * The external URL for a route, always with a trailing slash.
 *
 * The build writes each route as <route>/index.html, and a trailing slash is what
 * makes every static host resolve that by directory index — nginx, S3, GitHub
 * Pages, Netlify, Vercel, all of them, with no rewrite rule to configure. Without
 * it, `/services` is just an unknown path: hosts that fall back to the root
 * index.html would serve the home page's title and canonical under every URL,
 * which is precisely the duplication this change exists to avoid.
 *
 * Internally routes are still keyed slash-less; readRoute() normalises.
 */
export const hrefFor = (path: string) => (path === '/' ? '/' : `${path}/`);

export const PAGES: PageDef[] = [
    {
        key: 'home',
        path: '/',
        doc: 'Geeking Out Agency | AI Automation, Agents & Custom Software. Based in NYC',
        desc: 'NYC-based Digital Agency specializing in AI Agents, Automation, RAG Systems, and Custom Mobile/Web App Development. An engineering team shipping production software since 2007.',
    },
    {
        key: 'studio',
        path: '/studio',
        doc: 'Tour the Studio | Geeking Out Agency',
        desc: 'Walk through the Geeking Out studio in 3D: our services, products, team, arcade and Olivia, our AI guide, who answers questions. An NYC agency building AI and custom software since 2007.',
    },
    {
        key: 'services',
        path: '/services',
        nav: 'Services',
        doc: 'AI & Software Development Services in NYC | Geeking Out',
        desc: 'AI agents and automation, AI strategy sprints, RAG knowledge assistants, custom software and apps, video production and AI products, from an NYC team building since 2007.',
    },
    {
        key: 'products',
        path: '/products',
        nav: 'Products',
        doc: 'Products | Geeking Out Agency',
        desc: 'Explore our own products and ideas in development — Cafecito, Schoolz, Loomino.ai, Staffy.io, Kabonzo, UESDAD, Dog Kitchen and Mumu.',
    },
    {
        key: 'philosophy',
        path: '/philosophy',
        nav: 'Philosophy',
        doc: 'Philosophy | Geeking Out Agency',
        desc: 'How we decide what to build: solve the right problem, stay transparent and jargon-free, and keep pace with what is next.',
    },
    {
        key: 'team',
        path: '/team',
        nav: 'Team',
        doc: 'Team | Geeking Out Agency',
        desc: "Friendly faces, expert minds. We're easy to work with. Meet the in-house engineers, product, marketing and accounts team behind Geeking Out.",
    },
    {
        key: 'process',
        path: '/process',
        nav: 'Process',
        doc: 'Process | Geeking Out Agency',
        desc: 'How a project runs. Phase A – Discovery & Strategy: specifications, wireframes, estimates. Phase B – Development: data preparation, modelling, build, deployment and monitoring.',
    },
    {
        key: 'faq',
        path: '/faq',
        nav: 'FAQ',
        doc: 'FAQ | Geeking Out Agency',
        desc: 'Answers to what we get asked most: what agents and RAG systems actually do, what projects cost, how long they take, what happens to your data, and which AI models we use.',
    },
    {
        key: 'arcade',
        path: '/arcade',
        nav: 'Arcade',
        navNote: 'while you think',
        doc: 'Arcade | Geeking Out Agency',
        desc: 'Play Breakout, Snake, Asteroids and Invaders in the Geeking Out arcade. Choose a game and play with keyboard or touch controls.',
    },
    {
        key: 'contact',
        path: '/contact',
        doc: 'Start a Project | Geeking Out Agency',
        desc: "Describe your idea, and we'll get in touch. Tell us what you're working on and we'll help you identify the smartest path forward.",
    },
    {
        key: 'concierge',
        path: '/concierge',
        doc: 'Ask Olivia | Geeking Out Agency',
        desc: 'Ask Olivia, our AI guide, about Geeking Out services, products, and the team, or get help finding your way.',
        noIndex: true,
    },
    {
        key: 'about', path: '/about', doc: 'About Us | Geeking Out Agency',
        desc: 'A New York digital agency building useful, reliable software since 2007. Meet the people and principles behind Geeking Out.',
    },
    {
        key: 'testimonials', path: '/testimonials', doc: 'Client Feedback | Geeking Out Agency',
        desc: 'Read what our clients say about working with the Geeking Out team.',
    },
    {
        key: 'social', path: '/connect', doc: 'Stay Connected | Geeking Out Agency',
        desc: 'Find Geeking Out on social media, get in touch, and connect with the team.',
    },
    {
        key: 'terms',
        path: '/terms',
        doc: 'Terms of Service | Geeking Out Agency',
        desc: 'Terms of service for geekingout.net.',
        noIndex: true,
    },
    {
        key: 'privacy',
        path: '/privacy',
        doc: 'Privacy Policy | Geeking Out Agency',
        desc: 'Privacy policy for geekingout.net.',
        noIndex: true,
    },
];

// Sunny's own page (2026-12-14), the AI web developer in the CMS behind our sites. Like
// the service pages, it has no studio panel.
PAGES.push({
    key: 'sunny',
    path: '/sunny',
    doc: 'Sunny: the AI Web Developer Built Into Your CMS | Geeking Out',
    desc: 'Sunny is the AI web developer inside the CMS behind every site we build. Say what changed and Sunny updates your news, events, alerts and menu once you approve.',
    studio: false,
});

// Education's page (2026-12-18), at the address the old site's education page had.
PAGES.push({
    key: 'education',
    path: '/education',
    doc: 'Education Software Development for Schools & EdTech | Geeking Out',
    desc: 'Custom software for schools, districts and education companies: school websites and apps, classroom games, learning apps and platforms, built in-house in NYC.',
    studio: false,
});

// The service pages follow the rest, so every existing route keeps its place.
PAGES.push(...SERVICE_ROUTES.map(({ tag, slug, doc, desc }): PageDef => ({ key: `service-${tag}`, path: `/services/${slug}`, doc, desc, studio: false })));

/**
 * A case study per product (2026-12-14), at /products/<slug>/. `name` is the product's
 * PRODUCTS[].name in content.ts; the copy lives in case-study-content.js. Like the service
 * pages, they have no studio panel.
 */
export type CaseRoute = { name: string; slug: string; doc: string; desc: string };
export const CASE_ROUTES: CaseRoute[] = [
    {
        name: 'CAFECITO', slug: 'cafecito',
        doc: 'Cafecito Case Study: Merging AI Agents’ Code | Geeking Out',
        desc: 'How we built Cafecito, an open-source control plane that lets several AI coding agents land changes in one Git repository, with a test gate on every landing.',
    },
    {
        name: 'SCHOOLZ', slug: 'schoolz',
        doc: 'Schoolz Case Study: School Websites, Apps & CMS | Geeking Out',
        desc: 'How we built Schoolz: one platform for school websites, branded iOS and Android apps and a CMS office staff can run, with an AI web developer that asks before it publishes.',
    },
    {
        name: 'LOOMINO.AI', slug: 'loomino',
        doc: 'Loomino.ai Case Study: An AI-Native CMS | Geeking Out',
        desc: 'How we built Loomino, an AI-native CMS for agencies: edit client sites in plain English with Gemini or Claude, then publish by FTP, GitHub Pages or a static export.',
    },
    {
        name: 'STAFFY.IO', slug: 'staffy',
        doc: 'Staffy Case Study: A Shared Music Studio for iOS | Geeking Out',
        desc: 'How we built Staffy, a shared music studio for iPhone and iPad: record, invite musicians and build songs together without ever losing an original take.',
    },
    {
        name: 'KABONZO', slug: 'kabonzo',
        doc: 'Kabonzo Case Study: AI Classroom Games | Geeking Out',
        desc: 'How we built Kabonzo: eight classroom games, AI-drafted questions a teacher reviews, server-side grading and failover across five AI providers.',
    },
    {
        name: 'UESDAD', slug: 'uesdad',
        doc: 'UESDAD Case Study: A Neighborhood Community App | Geeking Out',
        desc: 'How we built UESDAD, a community app for Upper East Side dads: a feed, real local events, a gear market and messages, on iPhone and the web from one codebase.',
    },
    {
        name: 'DOG KITCHEN', slug: 'dog-kitchen',
        doc: 'Dog Kitchen Case Study: Tracking the AI Landscape | Geeking Out',
        desc: 'How we built Dog Kitchen: AI model prices, benchmarks, two indices of our own, a resource index and news, on static pages fed by a scheduled pipeline and a dated archive.',
    },
    {
        name: 'MUMU', slug: 'mumu',
        doc: 'Mumu Case Study: Early Learning Apps for Kids | Geeking Out',
        desc: 'How we built Mumu, playful learning apps for young children and their grown-ups: first words in nine languages, music and drawing, with no ads, accounts or uploads.',
    },
    // Our own agents (2026-12-21): not a product card, so it comes after the eight.
    {
        name: 'AGENTS', slug: 'agents',
        doc: 'AI Agents Case Study: Olivia, Sunny and More | Geeking Out',
        desc: 'How we built our own AI agents: Olivia for client email and chat, Lucia for project management, Sunny for editing websites, and a website assistant.',
    },
    // The 3D studio (2026-12-21): the site's own walkable street, after the agents.
    {
        name: '3D STUDIO', slug: 'studio',
        doc: '3D Studio Case Study: A Website You Walk Into | Geeking Out',
        desc: 'How we built our 3D studio: six blocks to walk, drive or fly in the browser, a cafe on the corner, day or night by your clock, and fast on phones.',
    },
];

PAGES.push(...CASE_ROUTES.map(({ slug, doc, desc }): PageDef => ({ key: `case-${slug}`, path: `/products/${slug}`, doc, desc, studio: false })));

export const NOT_FOUND: PageDef = {
    key: 'notFound',
    path: '/404',
    doc: 'Page not found | Geeking Out Agency',
    desc: 'That link does not lead anywhere on this site.',
    noIndex: true,
    // A not-found document should point at the site root rather than claim itself.
    canonical: '/',
};

/** The order the chapter pager walks. Contact and the legal pages sit outside it. */
export const CHAPTER_ORDER = ['home', 'services', 'products', 'philosophy', 'team', 'process', 'faq', 'arcade'];

/**
 * The site has been through two URL schemes. Anything still pointing at the
 * one-page anchors (#services) or at the hash router that replaced them
 * (#/services) is redirected to the real path on arrival, so old links, old
 * emails and anything already in a search index keep working.
 */
export const LEGACY_ANCHORS: Record<string, string> = {
    '#services': '/services',
    '#products': '/products',
    '#philosophy': '/philosophy',
    '#team': '/team',
    '#process': '/process',
    '#faqs': '/faq',
    '#contact': '/contact',
};
