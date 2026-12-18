// Education's own page at /education/ (2026-12-18; Victor read the draft and approved it
// the same day). The old WordPress site had a page at this address, people and search
// engines still ask for it, and the 12-17 lead that ChatGPT sent was a test-prep company
// asking for a testing platform: the site had no page that said we do this work.
//
// Ground rules for the copy, so it stays true:
// - Every fact about our own work is taken from the case studies (case-study-content.js)
//   and the products list: Schoolz, Kabonzo and Mumu. Nothing here is a claim those pages
//   don't already make.
// - What a client could ask for (a course, a practice-test platform, a portal) is written
//   as an offer and tied to the parts we have built, never as past work we haven't done.
// - The process, deliverables, price, timing and data lines are the custom-software
//   page's own, reused whole, so the two can't disagree.
// - Left out on purpose: any accessibility level or vendor status. Those are compliance
//   claims, and the old page's "DOE vendor" line is Victor's to restate, not ours to copy.
import { PHONE_TEL } from './content.ts';
import { SITE_ORIGIN } from './routes.ts';
import { e, icon, dots, pad } from './web-chrome.js';
import { contactForm, nextSteps } from './web-form.js';
import { serviceMotion, glyph } from './service-motion.js';
import { SERVICE_PAGES, servicePath, sectionHead, json, ORG, facts, proofBlock } from './service-pages.js';
import { casePath } from './case-study-pages.js';

export const EDUCATION_PATH = '/education/';

const BUILD = SERVICE_PAGES.find(sp => sp.tag === 'build');

const WORK = [
  ['globe', 'School websites and apps', 'Schoolz is our own platform: a school’s website, its own branded iPhone and Android app, and a CMS the office staff can run, fully managed by our team.', 'SCHOOLZ'],
  ['game', 'Classroom games', 'Kabonzo turns a teacher’s material into classroom games. AI drafts the questions, and the teacher reviews them before anyone plays.', 'KABONZO'],
  ['language', 'Early learning apps', 'Mumu is a family of playful learning apps for young children and their grown-ups: first words in nine languages, music and drawing.', 'MUMU'],
];

const BUILDS = [
  ['book', 'Learning platforms', 'A course, a curriculum or a practice program of your own, built around your material and the way you teach it.'],
  ['test', 'Practice and testing tools', 'Question banks, grading on the server and reports you can export: the parts we built for Kabonzo, shaped to your test.'],
  ['users', 'Portals for families and students', 'Forms, notices and a calendar families can reach from a phone, without making an account for everything.'],
  ['phone', 'iPhone and Android apps', 'An app in the App Store and Google Play, with the website and the admin to match.'],
  ['sparkle', 'AI with an adult in between', 'AI that drafts for a teacher or an office to approve. It never publishes or grades on its own say-so.'],
  ['plug', 'Connections to what you use', 'Google Classroom assignments, exports to CSV and PDF, and the systems your team already has.'],
];

const RULES = [
  ['approve', 'A person approves what AI drafts', 'In Kabonzo, AI drafts the questions and the teacher edits or replaces any of them before class. In Schoolz, Sunny drafts a change to the site and a person approves it before it goes live.'],
  ['lock', 'Answer keys stay on the server', 'Kabonzo’s students load the questions without the answers. Answers are checked by exact match on the server, never by a model.'],
  ['users', 'No accounts unless you need them', 'Kabonzo’s students join with a short code and a nickname. The school apps on Schoolz have no parent accounts.'],
  ['shield', 'Private by default for young children', 'Mumu has no ads, no analytics tools and no child accounts, and nothing a child makes is uploaded.'],
  ['language', 'Built for every family', 'Schoolz has a translation bar that puts each school’s own family languages first. Kabonzo’s interface comes in six languages.'],
];

const FAQS = [
  ['Do you work with schools and districts?', 'Yes. Schoolz, our own platform, is used by public and private schools, districts, and a few organizations that aren’t schools. We designed it, built it and run it every day.'],
  ['Can you build a practice or testing platform?', 'Yes. It is custom software, and the hard parts are ones we have already built for Kabonzo: question banks, a whole class joining at once, grading on the server so answer keys never reach a student’s device, and reports that export to CSV and PDF. Tell us the test and who takes it, and we’ll scope it with you.'],
  ['Do students or parents need accounts?', 'Only if your product needs them. In Kabonzo, students join with a short code and a nickname. The school apps on Schoolz have no parent accounts.'],
  ['How do you use AI around students?', 'With an adult in between. In Kabonzo, AI drafts the questions and the teacher edits or replaces any of them before class, and answers are checked by exact match on the server, never by a model. In Schoolz, Sunny drafts changes to a school’s site and a person approves each one.'],
  ['We only need a school website and app. Is that you?', 'Yes, and you don’t need a custom project for it. That is what Schoolz is for: your website, your own branded app and a CMS your office staff can run, fully managed for you.'],
  ...BUILD.faq.filter(([q]) => q === 'How much does a project cost?' || q === 'How long before we see something working?'),
];

const FORM = { title: 'What are you building for your students?', chips: ['A school website and app', 'A learning platform', 'A practice or testing tool', 'A portal for families or students', 'A learning app for kids', 'Something else'], placeholder: 'Who it’s for, what they need to do, and anything you use today…', submit: 'Send it to the team' };

const check = glyph('check', 20);
const TRUST = ['An in-house team in New York City since 2007', 'We run our own education products', 'The full price in writing before work starts'];

export function educationHead() {
  return `<section class="sv-hero lp-dots" aria-labelledby="pg-title"><div class="lp-wrap">
<nav class="sv-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><span aria-current="page">Education</span></li></ol></nav>
<div class="sv-hero-grid"><div class="sv-hero-copy"><span class="lp-label">For schools, districts and education companies</span><h1 id="pg-title">${dots('Education software, from a team that runs its own.')}</h1><p class="pg-lead">We build software for schools and the people who teach: school websites and apps, classroom games, and learning apps for young children. We run three education products of our own, and the same in-house team in New York City can build yours.</p><div class="sv-hero-actions"><a class="lp-btn" href="#start">Tell us what you need built${icon.down}</a><a class="sv-call" href="${PHONE_TEL}">Or call 646-883-4335</a></div><ul class="sv-trust">${TRUST.map(t => `<li>${check}${e(t)}</li>`).join('')}</ul></div>
<div class="sv-hero-art" style="--tint:${BUILD.tint}">${serviceMotion('build', BUILD.art)}</div></div>
</div></section>`;
}

export function educationPage() {
  const url = `${SITE_ORIGIN}${EDUCATION_PATH}`;
  const work = `<section class="lp-section" aria-labelledby="ed-work-title"><div class="lp-wrap">${sectionHead('ed-work-title', 'Our own products', 'Three we built and run', 'We don’t only build for clients. These three are ours, and each has a case study that says how it was built.')}<ul class="sv-related">${WORK.map(([ic, t, d, name]) => `<li><a href="${casePath(name)}"><span class="sv-uses-icon">${glyph(ic)}</span><strong>${e(t)}</strong><span>${e(d)}</span>${icon.out(18, '#A83A08')}</a></li>`).join('')}</ul></div></section>`;
  const builds = `<section class="lp-section" aria-labelledby="ed-builds-title"><div class="lp-wrap">${sectionHead('ed-builds-title', 'What we can build for you', 'Software built around your students', 'From one tool for one program to a platform a whole district uses, designed, built and supported by the same team.')}<ul class="sv-uses">${BUILDS.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
  const rules = `<section class="lp-section" aria-labelledby="ed-rules-title"><div class="lp-wrap">${sectionHead('ed-rules-title', 'How we build for classrooms', 'Rules we already work by', 'Software for children and schools has a higher bar. These are choices we made in our own products, and they come with us to yours.')}<ul class="sv-uses sv-uses--five">${RULES.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
  const steps = `<section class="lp-section" aria-labelledby="sv-steps-title"><div class="lp-wrap">${sectionHead('sv-steps-title', 'The process', 'How a project runs')}<ol class="sv-steps">${BUILD.steps.map(([t, d], n) => `<li><span class="sv-step-num" aria-hidden="true">${pad(n + 1)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol></div></section>`;
  const get = `<section class="lp-section" aria-labelledby="sv-get-title"><div class="lp-wrap"><div class="lp-panel sv-get-panel"><div class="sv-get"><div class="lp-heading"><span class="lp-label">Deliverables</span><h2 id="sv-get-title">What you get</h2></div><ul>${BUILD.get.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><a class="lp-btn lp-btn--ink" href="#start">Tell us what you need built${icon.down}</a></div><div class="sv-fit"><h3>Need a school website and app?</h3><p class="su-fit-note">That doesn’t take a custom project. Schoolz is ready today: your website, your own branded app and a CMS your office staff can run, fully managed for you.</p><a class="lp-more" href="${casePath('SCHOOLZ')}">Read the Schoolz case study${icon.out()}</a></div></div></div></section>`;
  const proof = proofBlock({ proof: { quote: 'Principal Kayode Ayetiwa', products: ['SCHOOLZ', 'KABONZO'], title: 'Work you can look at', text: 'Schoolz runs school websites and apps today. Kabonzo is in early access, by invitation. Both have a public site and a case study.' } });
  const form = `<section class="lp-section sv-start" id="start" aria-labelledby="sv-start-title"><div class="lp-wrap"><div class="sv-start-head"><span class="lp-label">Start here</span><h2 id="sv-start-title">${dots(FORM.title)}</h2><p class="pg-lead">Pick what fits, add a line or two, and a person on the team will read it.</p></div><div class="pg-contact"><div class="pg-contact-side">${nextSteps()}</div><div class="pg-card pg-form-card">${contactForm({ service: 'Education', chips: FORM.chips, placeholder: FORM.placeholder, submit: FORM.submit })}</div></div></div></section>`;
  const faqs = `<section class="lp-section" aria-labelledby="sv-faq-title"><div class="lp-wrap pg-narrow"><div class="lp-heading lp-heading--spaced"><span class="lp-label">Questions & answers</span><h2 id="sv-faq-title">Questions about education software</h2></div><div class="pg-faq">${FAQS.map(([q, a], n) => `<details><summary><span class="lp-num">${pad(n + 1)}</span><h3>${e(q)}</h3><span class="pg-plus" aria-hidden="true"></span></summary><p>${e(a)}</p></details>`).join('')}</div><p class="pg-aside">More answers on our <a href="/faq/">questions page</a>, or <a href="#start">ask us directly</a>.</p></div></section>`;
  const related = SERVICE_PAGES.filter(sp => sp.tag === 'build' || sp.tag === 'launch');
  const more = `<section class="lp-section" aria-labelledby="ed-related-title"><div class="lp-wrap">${sectionHead('ed-related-title', 'Also from the studio', 'Related services')}<ul class="sv-related">${related.map(sp => `<li><a href="${servicePath(sp.tag)}"><span class="sv-uses-icon">${glyph(sp.tag)}</span><strong>${e(sp.name)}</strong><span>${e(sp.lead)}</span>${icon.out(18, '#A83A08')}</a></li>`).join('')}<li><a href="/sunny/"><span class="sv-uses-icon">${glyph('sparkle')}</span><strong>Sunny</strong><span>The AI web developer inside the CMS behind every site we build, school sites included.</span>${icon.out(18, '#A83A08')}</a></li></ul></div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', '@id': `${url}#service`, name: 'Education software development', serviceType: 'Custom software for schools, districts and education companies', description: 'School websites and apps, classroom games, early learning apps and custom learning platforms, designed and built by an in-house team in New York City.', url, provider: ORG, audience: { '@type': 'EducationalAudience', educationalRole: 'administrator' }, areaServed: [{ '@type': 'City', name: 'New York' }, { '@type': 'Country', name: 'United States' }] },
      { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Education', EDUCATION_PATH]].map(([name, path], n) => ({ '@type': 'ListItem', position: n + 1, name, item: `${SITE_ORIGIN}${path}` })) },
      { '@type': 'FAQPage', mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return `${work}${builds}${rules}${steps}${get}${proof}${facts('Before you ask', 'Price, time and your data', BUILD.timing)}${form}${faqs}${more}${json(ld)}`;
}
