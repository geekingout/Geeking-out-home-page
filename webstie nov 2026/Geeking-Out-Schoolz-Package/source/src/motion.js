import './motion.css';

const mounted = new WeakMap();
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
const TEXT_EASE = 'cubic-bezier(.22,.8,.2,1)';

// Build actual word spans without flattening emphasis, line breaks, or text spacing.
function wordsFor(heading, trackedWords) {
  if (heading.dataset.motionHeading === 'true') return [...heading.querySelectorAll('.motion-word')];
  const textNodes = [];
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  for (const text of textNodes) {
    if (!text.textContent.trim() || text.parentElement.closest('svg, script, style, .motion-word')) continue;
    const fragment = document.createDocumentFragment();
    for (const part of text.textContent.match(/\s+|\S+/g) || []) {
      if (/^\s+$/.test(part)) fragment.append(document.createTextNode(part));
      else {
        const word = document.createElement('span');
        word.className = 'motion-word';
        word.textContent = part;
        trackedWords.add(word);
        fragment.append(word);
      }
    }
    text.replaceWith(fragment);
  }
  heading.dataset.motionHeading = 'true';
  return [...heading.querySelectorAll('.motion-word')];
}

export function mountPageMotion() {
  const main = document.getElementById('main-content');
  if (!main || !document.getElementById('home')) return () => {};
  mounted.get(main)?.();
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return () => {};

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = new Map();
  const active = new Map();
  const trackedWords = new Set();
  const sections = [...main.querySelectorAll(':scope > section:not(#home), :scope > .hero-stats')];
  const footer = document.querySelector('.site-footer');
  if (footer) sections.push(footer);
  let disposed = false, pagePaused = document.hidden;
  const listeners = [];
  const on = (target, event, handler, options) => {
    target.addEventListener(event, handler, options);
    listeners.push(() => target.removeEventListener(event, handler, options));
  };
  const inFrame = element => {
    const rect = element.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < innerHeight;
  };
  const animate = (element, frames, options) => {
    const animation = element.animate(frames, { fill: 'backwards', ...options });
    active.set(animation, element);
    animation.finished.then(() => active.delete(animation), () => active.delete(animation));
    return animation;
  };
  const show = record => {
    if (disposed || record.played || reduced.matches || pagePaused) return;
    record.played = true;
    record.element.dataset.motionState = 'revealed';
    // A focus jump must never animate a control away from its keyboard user.
    if (record.element.contains(document.activeElement)) return;
    if (record.kind === 'heading') {
      const words = wordsFor(record.element, trackedWords);
      words.forEach((word, index) => animate(word, [
        { opacity: 0, transform: 'translate3d(0, .6em, 0) rotateX(-18deg)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) rotateX(0deg)' },
      ], { duration: 820, delay: Math.min(index * 42, 280), easing: TEXT_EASE }));
    } else if (record.kind === 'visual') {
      const baseTransform = getComputedStyle(record.element).transform;
      const settled = baseTransform === 'none' ? 'translate3d(0, 0, 0) scale(1)' : baseTransform;
      const offset = `translate3d(0, 32px, 0) scale(.955)${baseTransform === 'none' ? '' : ` ${baseTransform}`}`;
      animate(record.element, [
        { opacity: .1, transform: offset },
        { opacity: 1, transform: settled },
      ], { duration: 1050, delay: 75, easing: EASE_OUT });
      const artwork = record.element.querySelector('.scene-art');
      if (artwork) {
        const artworkTransform = getComputedStyle(artwork).transform;
        animate(artwork, [
          { transform: `scale(1.035)${artworkTransform === 'none' ? '' : ` ${artworkTransform}`}` },
          { transform: artworkTransform === 'none' ? 'scale(1)' : artworkTransform },
        ], { duration: 1550, delay: 75, easing: EASE_OUT });
      }
    } else if (record.kind === 'eyebrow') {
      animate(record.element, [
        { opacity: 0, transform: 'translate3d(-12px, 0, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], { duration: 620, easing: EASE_OUT });
    } else {
      animate(record.element, [
        { opacity: 0, transform: `translate3d(0, ${record.kind === 'copy' ? 17 : 24}px, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], { duration: record.kind === 'copy' ? 740 : 860, delay: record.delay, easing: EASE_OUT });
    }
  };

  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const record = targets.get(entry.target);
      if (!record) continue;
      if (entry.isIntersecting) show(record);
      else for (const [animation, element] of active) {
        if (element === entry.target || entry.target.contains(element)) animation.cancel();
      }
    }
  }, { rootMargin: '0px 0px -5% 0px', threshold: .08 });

  const sectionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.dataset.motionActive = String(entry.isIntersecting && !reduced.matches && !pagePaused);
    }
  }, { rootMargin: '30px 0px', threshold: 0 });

  function register(selector, kind, stagger = 0) {
    for (const section of sections) {
      const elements = [...section.querySelectorAll(selector)];
      elements.forEach((element, index) => {
        if (targets.has(element) || element.closest('[data-no-motion]')) return;
        const directoryCard=element.closest('.home-directory .directory-card');
        if(directoryCard&&directoryCard!==element)return;
        element.dataset.motionItem = kind;
        const record = { element, kind, delay: Math.min((index % 4) * stagger, 180), played: false };
        targets.set(element, record);
        revealObserver.observe(element);
      });
    }
  }

  function synchronize() {
    root.dataset.pageMotion = reduced.matches ? 'reduced' : 'ready';
    root.dataset.motionPaused = String(pagePaused);
    if (reduced.matches || pagePaused) {
      for (const [animation] of active) {
        if (reduced.matches) animation.cancel();
        else animation.pause();
      }
    } else {
      for (const [animation, element] of active) {
        if (inFrame(element)) animation.play();
        else animation.cancel();
      }
      for (const record of targets.values()) if (inFrame(record.element)) show(record);
    }
    for (const section of sections) {
      section.dataset.motionActive = String(!reduced.matches && !pagePaused && inFrame(section));
    }
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    revealObserver.disconnect(); sectionObserver.disconnect();
    for (const [animation] of active) animation.cancel();
    active.clear(); listeners.forEach(remove => remove());
    for (const [element] of targets) { delete element.dataset.motionItem; delete element.dataset.motionState; }
    for (const section of sections) delete section.dataset.motionActive;
    for (const word of trackedWords) if (word.parentNode) word.replaceWith(...word.childNodes);
    for (const heading of main.querySelectorAll('[data-motion-heading]')) delete heading.dataset.motionHeading;
    delete root.dataset.pageMotion; delete root.dataset.motionPaused;
    mounted.delete(main);
  };

  try {
    // Nothing is hidden while waiting for JS, observers, fonts, or images. Motion
    // is a brief progressive enhancement applied only when content enters view.
    register('h2, .product-story h3, .process-phase h3', 'heading');
    register('.section-heading .site-eyebrow, .about-copy > .site-eyebrow, .testimonial-heading > .site-eyebrow, .arcade-teaser > div > .site-eyebrow, .contact-banner > div > .site-eyebrow, .process-phase .site-eyebrow', 'eyebrow');
    register('.chapter-visual, .process-visual, .product-art, .about-stamp, .arcade-sign', 'visual');
    register('.section-heading > p, .about-copy > p, .services-aside > p, .service-expanded > p, .faq-item > div > p, .product-outcome, .product-desc, .testimonial blockquote, .testimonial figcaption, .arcade-teaser > div > p, .contact-banner > div > p', 'copy', 45);
    register('.home-directory .directory-card, .hero-stats > div, .service-row, .service-topics, .services-aside > .site-inline-link, .philosophy-grid > article, .team-person, .process-phase li, .phase-letter, .about-facts > div, .product-tab, .product-links, .product-counter, .quote-controls, .faq-item, .contact-banner .site-button, .arcade-teaser .site-button, .footer-top > *, .footer-bottom', 'item', 55);
    // Also include standalone statistic rows if their wrapper changed during layout work.
    for (const element of main.querySelectorAll('.hero-stats > div')) {
      if (targets.has(element)) continue;
      const record = { element, kind: 'item', delay: Math.min(targets.size % 4 * 55, 165), played: false };
      element.dataset.motionItem = 'item'; targets.set(element, record); revealObserver.observe(element);
    }
    for (const section of sections) sectionObserver.observe(section);
    on(reduced, 'change', synchronize);
    on(document, 'visibilitychange', () => { pagePaused = document.hidden; synchronize(); });
    on(window, 'pageshow', () => { pagePaused = document.hidden; synchronize(); });
    on(window, 'pagehide', event => { if (event.persisted) { pagePaused = true; synchronize(); } else dispose(); });
    // Tab navigation exposes content immediately and leaves focus rings stable.
    on(main, 'focusin', event => {
      for (const [animation, element] of active) if (element.contains(event.target)) animation.cancel();
    });
    synchronize(); mounted.set(main, dispose);
    return dispose;
  } catch (error) {
    dispose();
    console.warn('Page motion is unavailable; all content remains readable.', error);
    return () => {};
  }
}
