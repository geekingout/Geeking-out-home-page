// Plays the services' motion art (service-motion.js). Each art loops through its steps
// while it is on screen: parts with data-s="n" come in at step n, parts with
// data-until="m" leave at step m, then the loop holds the finished frame and starts
// over. It opens on the finished frame, so a hero never first paints half-drawn.
// Off screen, or in a background tab, it stops; the CSS loops pause with it.
// Under reduced motion it does nothing, so every art keeps its finished frame.
export function mountMotion(root = document) {
  const arts = [...root.querySelectorAll('svg.sm')];
  if (!arts.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const state = new Map();
  const apply = st => { for (const part of st.parts) { const from = +part.dataset.s, until = +(part.dataset.until || Infinity); part.classList.toggle('on', st.step >= from && st.step < until); } };
  const setLive = (art, live) => {
    const st = state.get(art);
    art.classList.toggle('is-live', live);
    clearInterval(st.timer);
    st.timer = 0;
    if (!live || !st.max) return;
    st.timer = setInterval(() => {
      if (document.hidden) return;
      st.step = st.step >= st.max + st.hold ? 0 : st.step + 1;
      apply(st);
    }, st.tick);
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => { for (const entry of entries) setLive(entry.target, entry.isIntersecting); }, { rootMargin: '60px 0px' }) : null;
  for (const art of arts) {
    const parts = [...art.querySelectorAll('[data-s]')];
    const max = parts.reduce((m, part) => Math.max(m, +part.dataset.s), 0);
    state.set(art, { parts, max, step: max, timer: 0, tick: +art.dataset.tick || 600, hold: +art.dataset.hold || 5 });
    if (max) { art.classList.add('sm-ready'); apply(state.get(art)); }
    if (io) io.observe(art); else setLive(art, true);
  }
}
