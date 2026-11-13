// First-party page-view beacon → the SchoolzCMS `page_views` table, so
// geekingout.net traffic shows on the platform dashboard beside every other
// site it hosts. Anonymous INSERT is that table's design (platform migration
// 009) and the key below is the platform's PUBLIC anon key — the same one
// every school bundle ships; Postgres RLS is the boundary, not this key.
// Mirrors the platform's src/lib/analytics.ts semantics: per-tab session key,
// 10-second same-path dedupe, device bucket, bot flag. Fire-and-forget —
// every failure is swallowed, the page never notices.
const SUPABASE_URL = 'https://daskdpmluxhrjsekqlgt.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRhc2tkcG1sdXhocmpzZWtxbGd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5MDY0NDUsImV4cCI6MjA5NzQ4MjQ0NX0.940VDCrIiJrbtdPUUaKfLkbgcEbPja2XcNAZ2EVnnAE';
const SCHOOL_ID = 'e50b8160-b7b6-4679-8751-4d459989e2cd';
// Only count the real site — a local preview or another host writes nothing.
const TRACKED_HOSTS = /(^|\.)geekingout\.net$/;
const BOT_UA = /bot|crawl|spider|slurp|bingpreview|headless|lighthouse|prerender|facebookexternalhit|whatsapp|telegram/i;

let lastPath = '', lastAt = 0;

function sessionKey() {
  try {
    let key = sessionStorage.getItem('sw_session_key');
    if (!key) { key = crypto.randomUUID(); sessionStorage.setItem('sw_session_key', key); }
    return key;
  } catch { return crypto.randomUUID(); }
}

function device() { const w = window.innerWidth; return w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop'; }

function track() {
  try {
    if (!TRACKED_HOSTS.test(location.hostname)) return;
    const path = location.pathname;
    const now = Date.now();
    if (path === lastPath && now - lastAt < 10000) return;
    lastPath = path; lastAt = now;
    fetch(`${SUPABASE_URL}/rest/v1/page_views`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        school_id: SCHOOL_ID,
        path,
        referrer: document.referrer.slice(0, 500),
        session_key: sessionKey(),
        device: device(),
        is_bot: navigator.webdriver === true || BOT_UA.test(navigator.userAgent),
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

export function mountBeacon() {
  track();
  // The store shell navigates between panels with pushState — count those as
  // page views the way the platform SPA counts route changes.
  const wrap = method => {
    const original = history[method].bind(history);
    history[method] = (...args) => { const result = original(...args); queueMicrotask(track); return result; };
  };
  try { wrap('pushState'); wrap('replaceState'); } catch {}
  addEventListener('popstate', track);
}
