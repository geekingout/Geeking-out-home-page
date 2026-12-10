import './store-panels.css';
import { studioArtwork } from './studio.js';
import { FOUNDED, PHONE_DISPLAY, PHONE_TEL, EMAIL, WHATSAPP, PRODUCTS, QUOTES, SOCIAL } from './content.ts';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const pad = number => String(number).padStart(2, '0');
const arrow = '<span aria-hidden="true">↗</span>';
const bindings = new WeakMap();

export const specialPanelMeta = {
  menu: { title: 'Take a look around.', kicker: 'YOUR NEXT STOP' },
  about: { title: 'Geeking Out.', kicker: `CURIOUS SINCE ${FOUNDED}` },
  testimonials: { title: 'Client feedback', kicker: 'GEEKING OUT · DIGITAL AGENCY' },
  social: { title: 'Stay connected.', kicker: 'BEYOND THE SHOP' },
};

function renderMenu() {
  const stations = [
    { kind: 'workshop', href: '/services/', title: 'Services', description: 'Explore what we can build together.', number: '01' },
    { kind: 'products', href: '/products/', title: 'Our products', description: 'See what has come out of the workshop.', number: '02' },
    { kind: 'studio', href: '/team/', title: 'The team', description: 'Meet the people behind the work.', number: '03' },
  ];
  const shortcuts = [
    ['/concierge/', 'Ask Olivia', 'Our AI guide, any time of day'],
    ['/about/', 'About Geeking Out', 'Our story'],
    ['/philosophy/', 'Our philosophy', 'How we think'],
    ['/process/', 'How we work', 'From idea to launch'],
    ['/faq/', 'Questions & answers', 'Before you ask'],
    ['/arcade/', 'The arcade', 'A little off the clock'],
    ['/contact/', 'Start a project', 'The front counter'],
    ['/testimonials/', 'Client feedback', 'From the people we build with'],
    ['/connect/', 'Stay connected', 'Find us elsewhere'],
  ];
  return `<div class="store-panel store-menu"><div class="store-menu-intro"><p class="store-panel-lead">Pick a station. The store is right behind you.</p><a class="store-menu-home" href="/studio/">Back to the store <span aria-hidden="true">↶</span></a></div><div class="store-menu-stations">${stations.map(station => `<a class="store-station-card" href="${station.href}">${studioArtwork(station.kind)}<div class="store-station-copy"><div><h3>${station.title}</h3>${arrow}</div><p>${station.description}</p></div></a>`).join('')}</div><nav class="store-shortcuts" aria-label="More places in the store">${shortcuts.map(([href, title, subtitle]) => `<a href="${href}"><span><strong>${title}</strong><small>${subtitle}</small></span>${arrow}</a>`).join('')}</nav></div>`;
}

function renderPartnerBadge() {
  return `<section class="store-partner" aria-labelledby="store-partner-title"><a class="store-partner-link" href="https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh" target="_blank" rel="noopener noreferrer" aria-label="Claude Code Partner. View the badge on Credly in a new tab."><span class="store-partner-badge"><img src="/images/claude-partner-badge.png" alt="Claude Code Partner badge" width="180" height="180" loading="lazy" decoding="async"></span><div class="store-partner-copy"><span class="store-panel-kicker">OUR PARTNERSHIPS</span><h3 id="store-partner-title">Claude Code Partner</h3><span class="store-partner-verify">View the badge on Credly <span aria-hidden="true">↗</span></span></div></a></section>`;
}

function renderAbout() {
  const years = Math.max(0, new Date().getFullYear() - FOUNDED);
  const facts = [
    [String(FOUNDED), 'Founded in New York City'],
    [`${years}+`, 'Years building and supporting production software'],
    ['500+', 'Websites launched'],
    ['100+', 'Web applications built'],
    ['60+', 'Mobile apps shipped'],
    [String(PRODUCTS.length), 'Products of our own and ideas in development'],
    ['3M+', 'Active users across our apps'],
    ['20+', 'Industries served'],
  ];
  return `<div class="store-panel store-about"><div class="store-about-story"><div class="store-about-art">${studioArtwork('studio')}</div><div class="store-about-copy"><span class="store-panel-kicker">UPPER EAST SIDE · NEW YORK CITY</span><h3>Let’s build something<br>people <em>love to use.</em></h3><p>Since 2007, Geeking Out has helped businesses turn ambitious ideas into reliable, scalable digital products.</p><p>Our in-house team brings strategy, design, engineering, data, and AI together under one roof. Whether you need a high-performing website, a secure web platform, a mobile app, or intelligent agents that streamline your operations, you’ll work directly with the people building it.</p><p>From the first idea to launch—and every improvement that follows—we’re here to help you move faster, reduce complexity, and create technology that delivers real results.</p><div class="store-inline-actions"><a href="/team/">Meet the team ${arrow}</a><a href="/process/">How we work ${arrow}</a></div></div></div>${renderPartnerBadge()}<dl class="store-about-facts">${facts.map(([value, label]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><div class="store-about-next"><p>Based in New York. Building for businesses in New York and beyond.</p><a class="store-panel-action" href="/contact/">Start a conversation ${arrow}</a></div></div>`;
}

function renderTestimonials() {
  const signal = '<svg viewBox="0 0 120 34" fill="none" aria-hidden="true"><path d="M2 27h25l15-20h24l15 20h36"/><path d="M2 7h25l15 20h24L81 7h36"/><circle cx="42" cy="7" r="3"/><circle cx="81" cy="27" r="3"/></svg>';
  return `<div class="store-panel store-reviews studio-feedback"><div class="studio-feedback-toolbar"><span class="studio-feedback-label">CLIENT PERSPECTIVES</span><div class="store-review-navigation" role="group" aria-label="Testimonial navigation"><button type="button" data-review-direction="-1" aria-label="Previous testimonial" aria-controls="store-review-window"><span aria-hidden="true">←</span></button><span class="store-review-count" data-store-review-count>${pad(1)} / ${pad(QUOTES.length)}</span><button type="button" data-review-direction="1" aria-label="Next testimonial" aria-controls="store-review-window"><span aria-hidden="true">→</span></button></div></div><div class="studio-feedback-track" aria-hidden="true">${QUOTES.map((_,index)=>`<span data-review-step="${index}"${index===0?' class="is-current"':''}></span>`).join('')}</div><div class="store-review-window" id="store-review-window" aria-live="polite" aria-atomic="true">${QUOTES.map((quote,index)=>`<figure class="store-review" data-store-review data-store-review-index="${index}" role="group" aria-roledescription="slide" aria-label="Testimonial ${index+1} of ${QUOTES.length}"${index?' hidden':''}><div class="studio-feedback-record" aria-hidden="true"><span>“</span>${signal}</div><blockquote>${escape(quote.text)}</blockquote><figcaption><span class="store-review-avatar" aria-hidden="true">${escape(quote.name.slice(0,1))}</span><span><strong>${escape(quote.name)}</strong><small>${escape(quote.org)}</small></span></figcaption></figure>`).join('')}</div></div>`;
}

function renderSocial() {
  const networks = SOCIAL.filter(network => !['PayPal', 'Stripe', 'WhatsApp'].includes(network.label));
  const payments = SOCIAL.filter(network => ['PayPal', 'Stripe'].includes(network.label));
  const monograms = { 'X (Twitter)': 'X', Facebook: 'f', GitHub: 'gh', LinkedIn: 'in', Discord: 'd/', YouTube: '▶' };
  return `<div class="store-panel store-connect"><p class="store-panel-lead">A question, an idea, or just a hello. Here’s where to find us.</p><div class="store-contact-channels"><a href="mailto:${escape(EMAIL)}"><span class="store-channel-symbol" aria-hidden="true">@</span><span><small>EMAIL THE TEAM</small><strong>${escape(EMAIL)}</strong></span>${arrow}</a><a href="${escape(PHONE_TEL)}"><span class="store-channel-symbol" aria-hidden="true">☎</span><span><small>GIVE US A CALL</small><strong>${escape(PHONE_DISPLAY)}</strong></span>${arrow}</a><a href="${escape(WHATSAPP)}" target="_blank" rel="noopener noreferrer"><span class="store-channel-symbol" aria-hidden="true">↗</span><span><small>SAY HELLO ON WHATSAPP</small><strong>646-883-4335</strong></span>${arrow}</a></div><nav class="store-social-grid" aria-label="Geeking Out social accounts">${networks.map(network => `<a href="${escape(network.href)}" target="_blank" rel="noopener noreferrer"><span class="store-network-symbol" aria-hidden="true">${escape(monograms[network.label] || network.label.slice(0, 2))}</span><span>${escape(network.label)}</span>${arrow}</a>`).join('')}</nav><div class="store-connect-foot"><a href="/contact/">Have a project in mind? ${arrow}</a>${payments.map(network => `<a href="${escape(network.href)}" target="_blank" rel="noopener noreferrer">${escape(network.label)} ${arrow}</a>`).join('')}</div></div>`;
}

export function renderSpecialPanel(key) {
  const renderers = { menu: renderMenu, about: renderAbout, testimonials: renderTestimonials, social: renderSocial };
  return renderers[key]?.() || '';
}

export function bindSpecialPanel(host, key) {
  if (!host) return () => {};
  bindings.get(host)?.();
  if (key !== 'testimonials') return () => {};
  const reviews = [...host.querySelectorAll('[data-store-review]')];
  const counter = host.querySelector('[data-store-review-count]');
  const steps = [...host.querySelectorAll('[data-review-step]')];
  if (!reviews.length) return () => {};
  let index = Math.max(0, reviews.findIndex(review => !review.hidden));
  const choose = step => {
    reviews[index].hidden = true;
    index = (index + step + reviews.length) % reviews.length;
    reviews[index].hidden = false;
    if (counter) counter.textContent = `${pad(index + 1)} / ${pad(reviews.length)}`;
    steps.forEach(step => step.classList.toggle('is-current', Number(step.dataset.reviewStep) === index));
  };
  const onClick = event => {
    const control = event.target.closest?.('[data-review-direction]');
    if (!control || !host.contains(control)) return;
    event.preventDefault();
    choose(Number(control.dataset.reviewDirection) < 0 ? -1 : 1);
  };
  const onKeydown = event => {
    if (!event.target.closest?.('[data-review-direction]')) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') choose(-index);
    else if (event.key === 'End') choose(reviews.length - 1 - index);
    else choose(event.key === 'ArrowLeft' ? -1 : 1);
  };
  host.addEventListener('click', onClick);
  host.addEventListener('keydown', onKeydown);
  const cleanup = () => {
    host.removeEventListener('click', onClick);
    host.removeEventListener('keydown', onKeydown);
    bindings.delete(host);
  };
  bindings.set(host, cleanup);
  return cleanup;
}
