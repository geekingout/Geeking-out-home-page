// Sunny's own page at /sunny/ (2026-12-14). Victor: "for sunny add a dedicated page here
// about sunny. not external, right now it goes to schoolz.me". The homepage's Sunny band and
// the agents page's proof linked to schoolz.me/sunny, a page written for schools.
//
// Ground rules for the copy, so it stays true:
// - It is schoolz.me/sunny's approved copy, widened from schools to every site we build
//   (Victor, 2026-12-10: "its not just for schoolz"). Only the examples' nouns changed
//   (a school's PTA meeting is a workshop here); every capability is one Sunny has.
// - What Sunny can and can't change, and the privacy lines, match the CMS's own record
//   (SchoolzCMS docs/25-cms-agent.md): no message text is stored, the browser runs the
//   tools on the admin's own session, nothing is written without a click.
// - Left out on purpose: schoolz.me's "first of its kind" claim, which was about school
//   platforms only, and any price (the monthly cap is ours, not a plan).
import { PHONE_TEL, SERVICES } from './content.ts';
import { SITE_ORIGIN } from './routes.ts';
import { e, icon, dots, pad } from './web-chrome.js';
import { contactForm, nextSteps } from './web-form.js';
import { serviceMotion, glyph } from './service-motion.js';
import { SERVICE_PAGES, servicePath, sectionHead, compareCols, json, ORG } from './service-pages.js';

export const SUNNY_PATH = '/sunny/';

const ASKS = [
  ['layout', 'Here’s the flyer for our open house. Post it, and put it on the home page too.', 'Writes the news post with the flyer as its picture and a download, plus a home-page popup.'],
  ['clock', 'Add the spring workshops, April 9, 1 to 3 and 5 to 7.', 'Creates the calendar events at the right times.'],
  ['trigger', 'We close early Friday at 2. Make it an alert until Friday night.', 'Puts the alert across the top of every page and takes it down on time.'],
  ['users', 'Maria Rivera is our new program director. Add her to the team.', 'Adds her to your staff directory with her title and contact details.'],
  ['shapes', 'Put these 24 event photos in a new album.', 'Creates the album, uploads the photos (iPhone photos included) and picks a cover.'],
  ['phone', 'Add the member handbook to the menu, and our new number is 212-555-0142.', 'Updates the menu, links, quick links, contact details and the home page’s headline and button.'],
];

const STEPS = [
  ['Ask', 'Open “Ask Sunny” in the CMS and type, or tap the microphone and talk. Attach a flyer, a PDF or a camera roll of photos if the change needs one.'],
  ['Review', 'Every change arrives as a card showing what it was and what it will be, with the same labels as your editors. Change a word, skip it, or approve it.'],
  ['Publish', 'Click Apply and it’s live on your website. Changed your mind? Undo puts it back exactly as it was.'],
];

const SAFE = [
  ['approve', 'A person approves every change', 'Sunny proposes; you decide. Nothing is published on Sunny’s say-so, and deleting anything takes its own separate click.'],
  ['lock', 'Only what you could do yourself', 'Sunny works inside your own signed-in session, with your permissions and nothing more. It can’t reach anyone else’s site.'],
  ['swap', 'Undo on every change', 'Each applied card keeps what was there before, so one click restores it, including uploaded photos and files.'],
  ['shield', 'Stays out of form submissions', 'What people send through your forms, like inquiries and registrations, is not something Sunny can open. Its work is your public content.'],
  ['database', 'We don’t keep your chats', 'Conversations live in your browser tab. Our servers record that a request happened and what it cost, not what you said.'],
  ['sparkle', 'Honest about being AI', 'Sunny is a friendly name, not a disguise. Ask, and Sunny will tell you plainly that it is an AI assistant.'],
];

const CAN = ['News posts, with pictures and downloads', 'Events on your calendar', 'Alerts across the top of every page', 'Your staff directory', 'Photo albums', 'The home-page popup', 'The menu, links and quick links', 'Contact details', 'The home page’s headline and first button'];
const TEAM_DOES = ['Design changes and new page layouts', 'Logos and header images', 'Domains', 'Admin accounts and settings'];

const COMPARE = {
  cols: [
    ['The usual way', 'Minutes on a good day, days on a bad one', ['Find the login and remember which menu it’s under', 'Hunt for the right editor and the right field', 'Resize the flyer, upload it, write the post', 'Or email your web vendor and wait for a reply']],
    ['With Sunny', 'Done in the time it takes to say it', ['Say what changed', 'Check the card', 'Click Apply']],
  ],
};

const FAQS = [
  ['Is Sunny a person?', 'No. Sunny is an AI assistant built into the CMS behind our sites, and it will say so if you ask. When a job needs a person, Sunny sends it to our developers, who are real people in New York.'],
  ['Can Sunny break our website?', 'Sunny can only propose changes. You see each one before it’s applied, and every applied change has an Undo. Sunny also works with your own permissions, so it can’t do anything you couldn’t do yourself in the CMS.'],
  ['What can’t Sunny do yet?', 'Design changes, logos and header images, page-builder layouts, domains, admin accounts and feature settings are handled by our team. Ask Sunny anyway: it will say it can’t, and offer to send the request to our developers for you.'],
  ['Does Sunny see what people send us through our forms?', 'No. Sunny works with your public content, like news, events, staff, alerts, links and the menu. Submissions people send through your forms are not available to it.'],
  ['Do we need to learn anything new?', 'No. If you can write an email, you can use Sunny. Every card uses the same labels as the editors you already have, and the editors are still there whenever you’d rather do it by hand.'],
  ['Is Sunny only for schools?', 'No. Sunny started in Schoolz, our platform for schools, and now comes with every site we build.'],
  ['How do we get Sunny?', 'Sunny comes with the CMS behind every site we build, and we switch it on site by site. Already a client? Ask us to turn it on. Planning a new site? Tell us about it and we’ll show you Sunny at work.'],
];

const FORM = { title: 'Want to see Sunny on your site?', chips: ['Book a Sunny demo', 'Turn Sunny on for our site', 'A new website with Sunny'], placeholder: 'Your website, who updates it today, and what changes most often…', submit: 'Send it to the team' };

const check = glyph('check', 20);
const TRUST = ['A person approves every change', 'Undo on every change', 'Comes with every site we build'];
const ART = 'Example: someone tells Sunny they are closed December 25. Sunny drafts an alert and a calendar change as one card, and once they apply it, the change is live with an Undo.';

export function sunnyHead() {
  return `<section class="sv-hero lp-dots" aria-labelledby="pg-title"><div class="lp-wrap">
<nav class="sv-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><span aria-current="page">Sunny</span></li></ol></nav>
<div class="sv-hero-grid"><div class="sv-hero-copy"><span class="lp-label">Built into every site we build</span><h1 id="pg-title">${dots('Meet Sunny, your AI web developer.')}</h1><p class="pg-lead">Tell Sunny what changed, typed or spoken, in your own words. Sunny drafts the update, shows you exactly what will change, and publishes it to your website the moment you approve.</p><div class="sv-hero-actions"><a class="lp-btn" href="#start">See Sunny on your site${icon.down}</a><a class="sv-call" href="${PHONE_TEL}">Or call 646-883-4335</a></div><ul class="sv-trust">${TRUST.map(t => `<li>${check}${e(t)}</li>`).join('')}</ul></div>
<div class="sv-hero-art" style="--tint:#F3DBC4">${serviceMotion('sunny', ART)}</div></div>
</div></section>`;
}

export function sunnyPage() {
  const url = `${SITE_ORIGIN}${SUNNY_PATH}`;
  const asks = `<section class="lp-section" aria-labelledby="su-asks-title"><div class="lp-wrap">${sectionHead('su-asks-title', 'What you can ask', 'Say it the way you’d say it to a person.', 'Sunny knows your site: its news, calendar, team, menu and pages. Ask in plain words and Sunny works out which part to update.')}<ul class="sv-uses su-asks">${ASKS.map(([ic, q, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>“${e(q)}”</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
  const steps = `<section class="lp-section" aria-labelledby="su-steps-title"><div class="lp-wrap">${sectionHead('su-steps-title', 'How it works', 'You stay the editor. Sunny does the clicking.')}<ol class="sv-steps su-steps">${STEPS.map(([t, d], n) => `<li><span class="sv-step-num" aria-hidden="true">${pad(n + 1)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol></div></section>`;
  const compare = `<section class="lp-section" aria-labelledby="su-compare-title"><div class="lp-wrap">${sectionHead('su-compare-title', 'Before and after', 'No tickets. No waiting. Just ask.')}${compareCols(COMPARE)}</div></section>`;
  const safe = `<section class="lp-section" aria-labelledby="su-safe-title"><div class="lp-wrap">${sectionHead('su-safe-title', 'Safe by design', 'Built to be trusted with your website.', 'Sunny was designed for the people who answer for a website: whoever runs it, approves it and keeps it private.')}<ul class="sv-uses">${SAFE.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
  const scope = `<section class="lp-section" aria-labelledby="su-scope-title"><div class="lp-wrap"><div class="lp-panel sv-get-panel"><div class="sv-get"><div class="lp-heading"><span class="lp-label">In your CMS</span><h2 id="su-scope-title">What Sunny can change</h2></div><ul>${CAN.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><a class="lp-btn lp-btn--ink" href="#start">See Sunny on your site${icon.down}</a></div><div class="sv-fit"><h3>Handled by our team</h3><ul class="sv-fit-not">${TEAM_DOES.map(t => `<li>${glyph('list', 20)}<span>${e(t)}</span></li>`).join('')}</ul><p class="su-fit-note">Ask Sunny anyway: it will say it can’t, and offer to send the request to our developers.</p></div></div></div></section>`;
  const handoff = `<section class="lp-section" aria-labelledby="su-team-title"><div class="lp-wrap"><div class="su-team"><div class="su-team-copy"><span class="lp-label">A real team behind it</span><h2 id="su-team-title">${dots('When it’s a bigger job, Sunny brings in our developers.')}</h2><p>A new page design, a logo swap, a domain: if a request is beyond what Sunny does on its own, it drafts the request for our team in New York. You read it, edit it, and send it with one click. Your site and the page you were on go with it, so nobody has to ask twice.</p></div>
<div class="su-handoff" role="img" aria-label="Example: Sunny drafts a request to our developers to redesign an Events page, ready to send"><span class="su-handoff-label">Send to our developer</span><p>Please redesign our Events page: a photo banner at the top, then one card per program with its dates. Photos to follow.</p><div class="su-handoff-foot"><span>From: Events page</span><span class="su-handoff-send">Send</span></div></div></div></div></section>`;
  const form = `<section class="lp-section sv-start" id="start" aria-labelledby="sv-start-title"><div class="lp-wrap"><div class="sv-start-head"><span class="lp-label">Start here</span><h2 id="sv-start-title">${dots(FORM.title)}</h2><p class="pg-lead">Pick what fits, add a line or two, and a person on the team will read it.</p></div><div class="pg-contact"><div class="pg-contact-side">${nextSteps()}</div><div class="pg-card pg-form-card">${contactForm({ service: 'Sunny', chips: FORM.chips, placeholder: FORM.placeholder, submit: FORM.submit })}</div></div></div></section>`;
  const faqs = `<section class="lp-section" aria-labelledby="sv-faq-title"><div class="lp-wrap pg-narrow"><div class="lp-heading lp-heading--spaced"><span class="lp-label">Questions & answers</span><h2 id="sv-faq-title">Questions about Sunny</h2></div><div class="pg-faq">${FAQS.map(([q, a], n) => `<details><summary><span class="lp-num">${pad(n + 1)}</span><h3>${e(q)}</h3><span class="pg-plus" aria-hidden="true"></span></summary><p>${e(a)}</p></details>`).join('')}</div><p class="pg-aside">More answers on our <a href="/faq/">questions page</a>, or <a href="#start">ask us directly</a>.</p></div></section>`;
  const related = SERVICE_PAGES.filter(sp => sp.tag === 'build' || sp.tag === 'agents');
  const more = `<section class="lp-section" aria-labelledby="su-related-title"><div class="lp-wrap">${sectionHead('su-related-title', 'Also from the studio', 'Where Sunny comes from')}<ul class="sv-related">${related.map(sp => `<li><a href="${servicePath(sp.tag)}"><span class="sv-uses-icon">${glyph(sp.tag)}</span><strong>${e(sp.name)}</strong><span>${e(SERVICES.find(s => s.tag === sp.tag).description)}</span>${icon.out(18, '#A83A08')}</a></li>`).join('')}<li><a href="/products/"><span class="sv-uses-icon">${glyph('shapes')}</span><strong>Our products</strong><span>Software we build and run ourselves, from Schoolz, where Sunny started, to apps on the App Store.</span>${icon.out(18, '#A83A08')}</a></li></ul></div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'SoftwareApplication', '@id': `${url}#sunny`, name: 'Sunny', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', description: 'The AI web developer inside the CMS behind every site Geeking Out builds. Say what changed, review the card, and publish when you approve.', url, creator: ORG },
      { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Sunny', SUNNY_PATH]].map(([name, path], n) => ({ '@type': 'ListItem', position: n + 1, name, item: `${SITE_ORIGIN}${path}` })) },
      { '@type': 'FAQPage', mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return `${asks}${steps}${compare}${safe}${scope}${handoff}${form}${faqs}${more}${json(ld)}`;
}
