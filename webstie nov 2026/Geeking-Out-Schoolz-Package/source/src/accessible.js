// The accessible version of geekingout.net: every word of the 3D store's
// content on one plain, semantic page — no WebGL, no dialogs, no motion.
// Rendered at build time from the same content.ts the store uses, so the two
// can never disagree. Targets WCAG 2.2 AA: landmarks, one h1 and an ordered
// heading outline, a skip link, visible focus, 4.5:1+ text contrast in both
// color schemes, 44px targets, and a labelled contact form whose errors are
// tied to their fields.
import { FOUNDED, PHONE_DISPLAY, PHONE_TEL, WHATSAPP, EMAIL, SERVICES, PRODUCTS, TEAM, QUOTES, PHILOSOPHY, PROCESS, FAQ, SOCIAL, TERMS, PRIVACY } from './content.ts';

const e = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const newTab = '<span class="a11y-visually-hidden"> (opens in a new tab)</span>';
const external = (href, label) => `<a href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}${newTab}</a>`;

// Legal copy is plain text: numbered lines are headings, "- " lines are list
// items, blank lines separate paragraphs.
function legalText(text) {
  return text.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
    const out = [];
    let list = [];
    const flush = () => { if (list.length) { out.push(`<ul>${list.map(item => `<li>${e(item)}</li>`).join('')}</ul>`); list = []; } };
    for (const line of lines) {
      if (line.startsWith('- ')) { list.push(line.slice(2)); continue; }
      flush();
      out.push(/^\d+\.\s/.test(line) && line.length < 60 ? `<h3>${e(line)}</h3>` : `<p>${e(line)}</p>`);
    }
    flush();
    return out.join('');
  }).join('');
}

const SECTIONS = [
  ['about', 'About us'],
  ['services', 'Services'],
  ['products', 'Our products'],
  ['process', 'How a project runs'],
  ['philosophy', 'How we think'],
  ['team', 'The team'],
  ['feedback', 'Client feedback'],
  ['faq', 'Questions and answers'],
  ['contact', 'Start a project'],
];

export function renderAccessible() {
  const years = new Date().getFullYear() - FOUNDED;
  return `<a class="a11y-skip" href="#main">Skip to main content</a>
<header class="a11y-header">
  <div class="a11y-wrap a11y-header-row">
    <p class="a11y-brand"><a href="/accessible/"><span class="a11y-mark" aria-hidden="true">g/</span> Geeking Out</a></p>
    <div class="a11y-tools">
      <div class="a11y-textsize" role="group" aria-label="Text size">
        <span class="a11y-textsize-label" aria-hidden="true">Text size</span>
        <button type="button" data-text-size="100" aria-pressed="true">A<span class="a11y-visually-hidden"> normal text</span></button>
        <button type="button" data-text-size="125" aria-pressed="false">A+<span class="a11y-visually-hidden"> larger text</span></button>
        <button type="button" data-text-size="150" aria-pressed="false">A++<span class="a11y-visually-hidden"> largest text</span></button>
      </div>
      <a class="a11y-button a11y-button-quiet" href="/studio/">Go to the 3D store</a>
    </div>
  </div>
</header>
<nav class="a11y-toc" aria-label="On this page">
  <div class="a11y-wrap">
    <h2 class="a11y-toc-title">On this page</h2>
    <ul>${SECTIONS.map(([id, label]) => `<li><a href="#${id}">${e(label)}</a></li>`).join('')}</ul>
  </div>
</nav>
<main id="main" tabindex="-1">
  <div class="a11y-wrap">
    <h1>Geeking Out — accessible version</h1>
    <p class="a11y-lead">We build automations, AI agents, and custom software for businesses in New York and beyond. This page has everything from our 3D store in a simple layout that works with screen readers, keyboards, zoom, and high-contrast settings.</p>
    <p><a class="a11y-button" href="#contact">Start a project</a></p>

    <section id="about" aria-labelledby="about-title">
      <h2 id="about-title">About us</h2>
      <p>Since ${FOUNDED}, Geeking Out has helped businesses turn ambitious ideas into reliable, scalable digital products.</p>
      <p>Our in-house team brings strategy, design, engineering, data, and AI together under one roof. Whether you need a high-performing website, a secure web platform, a mobile app, or intelligent agents that streamline your operations, you’ll work directly with the people building it.</p>
      <p>From the first idea to launch—and every improvement that follows—we’re here to help you move faster, reduce complexity, and create technology that delivers real results.</p>
      <ul class="a11y-facts">
        <li><strong>${years}+ years</strong> building and supporting production software</li>
        <li><strong>${PRODUCTS.length} products</strong> of our own, and ideas taking shape</li>
        <li><strong>20+ industries</strong> served</li>
      </ul>
      <p>We’re based on the Upper East Side of New York City.</p>
    </section>

    <section id="services" aria-labelledby="services-title">
      <h2 id="services-title">Services</h2>
      ${SERVICES.map(service => `<article class="a11y-card">
        <h3>${e(service.title)}</h3>
        <p class="a11y-summary">${e(service.description)}</p>
        <p>${e(service.explanation)}</p>
      </article>`).join('')}
    </section>

    <section id="products" aria-labelledby="products-title">
      <h2 id="products-title">Our products</h2>
      <p>Software we build and run ourselves, from products you can use today to new ideas in development.</p>
      ${PRODUCTS.map(product => `<article class="a11y-card">
        <h3>${e(product.name)} <span class="a11y-tag">${e(product.category)}</span></h3>
        <p class="a11y-summary">${e(product.outcome)}</p>
        <p>${e(product.desc)}</p>
        ${product.links?.length ? `<ul class="a11y-links">${product.links.map(link => `<li>${external(link.href, `${e(product.name)}: ${e(link.label)}`)}</li>`).join('')}</ul>` : ''}
      </article>`).join('')}
    </section>

    <section id="process" aria-labelledby="process-title">
      <h2 id="process-title">How a project runs</h2>
      ${PROCESS.map(phase => `<h3>${e(phase.phase)}</h3><ol>${phase.steps.map(step => `<li>${e(step)}</li>`).join('')}</ol>`).join('')}
    </section>

    <section id="philosophy" aria-labelledby="philosophy-title">
      <h2 id="philosophy-title">How we think</h2>
      ${PHILOSOPHY.map(item => `<h3>${e(item.title)}</h3><p>${e(item.description)}</p>`).join('')}
    </section>

    <section id="team" aria-labelledby="team-title">
      <h2 id="team-title">The team</h2>
      <ul class="a11y-team">${TEAM.map(member => `<li><strong>${e(member.name)}</strong> — ${e(member.role)}${member.linkedin ? ` (${external(member.linkedin, `${e(member.name)} on LinkedIn`)})` : ''}</li>`).join('')}</ul>
    </section>

    <section id="feedback" aria-labelledby="feedback-title">
      <h2 id="feedback-title">Client feedback</h2>
      ${QUOTES.map(quote => `<figure class="a11y-quote"><blockquote><p>${e(quote.text)}</p></blockquote><figcaption>— ${e(quote.name)}, ${e(quote.org)}</figcaption></figure>`).join('')}
    </section>

    <section id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Questions and answers</h2>
      ${FAQ.map(item => `<h3>${e(item.question)}</h3><p>${e(item.answer)}</p>`).join('')}
    </section>

    <section id="contact" aria-labelledby="contact-title">
      <h2 id="contact-title">Start a project</h2>
      <p>Tell us what you’re working on. A person reads every message the same day, and we reply with questions or a rough shape for the work.</p>
      <h3>Talk to us directly</h3>
      <ul class="a11y-links">
        <li>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></li>
        <li>Phone: <a href="${PHONE_TEL}">${PHONE_DISPLAY}</a></li>
        <li>${external(WHATSAPP, 'Message us on WhatsApp')}</li>
        <li>Upper East Side, New York City</li>
      </ul>
      <h3>Or send us a message</h3>
      <p id="contact-required-note">Fields marked “required” must be filled in.</p>
      <form id="site-contact-form" class="a11y-form" novalidate aria-describedby="contact-required-note">
        <div class="a11y-field">
          <label for="contact-name">Your name <span class="a11y-required">(required)</span></label>
          <input id="contact-name" name="name" autocomplete="name" maxlength="120" required aria-required="true" aria-describedby="contact-name-error">
          <p id="contact-name-error" class="a11y-error"></p>
        </div>
        <div class="a11y-field">
          <label for="contact-email">Email address <span class="a11y-required">(required)</span></label>
          <input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required aria-required="true" aria-describedby="contact-email-error">
          <p id="contact-email-error" class="a11y-error"></p>
        </div>
        <div class="a11y-field">
          <label for="contact-organization">Organization <span class="a11y-optional">(optional)</span></label>
          <input id="contact-organization" name="organization" autocomplete="organization" maxlength="200">
        </div>
        <div class="a11y-field">
          <label for="contact-description">What are you working on? <span class="a11y-required">(required)</span></label>
          <textarea id="contact-description" name="description" rows="7" maxlength="5000" required aria-required="true" aria-describedby="contact-description-error"></textarea>
          <p id="contact-description-error" class="a11y-error"></p>
        </div>
        <div class="a11y-honeypot" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div id="contact-status" class="a11y-status" role="status" aria-live="polite"></div>
        <button type="submit" id="contact-submit" class="a11y-button">Send message</button>
      </form>
    </section>
  </div>
</main>
<footer class="a11y-footer">
  <div class="a11y-wrap">
    <p>© ${new Date().getFullYear()} Geeking Out, LLC · Upper East Side, New York City · Since ${FOUNDED}</p>
    <ul class="a11y-links a11y-social">${SOCIAL.filter(link => link.label !== 'WhatsApp').map(link => `<li>${external(link.href, e(link.label))}</li>`).join('')}</ul>
    <details><summary>Terms of service</summary><div class="a11y-legal">${legalText(TERMS)}</div></details>
    <details><summary>Privacy policy</summary><div class="a11y-legal">${legalText(PRIVACY)}</div></details>
    <p><a href="/studio/">Go to the 3D store</a></p>
  </div>
</footer>`;
}
