/**
 * Motion graphics for the six services, drawn on a 2D canvas. Shared by the
 * in-store screens (live-screens.js) and the Services panel; no three.js here,
 * so the panel bundle stays light.
 */
export const BG = '#242429', INK = '#ede2c8', MUTED = '#bcb5aa', LINE = '#4a484f', ORANGE = '#e96c37', DIM = '#3a393f';
export const CONDENSED = '"Barlow Condensed", "Arial Narrow", Arial';
export const BODY = 'Barlow, Arial';
export const clamp01 = t => Math.min(1, Math.max(0, t));
export const ease = t => { t = clamp01(t); return t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; };
export const pad = n => String(n).padStart(2, '0');

export function round(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// ── Service motion graphics ─────────────────────────────────────────────────
// One per service tag, each drawn into the box (x, y, w, h) at time t (s).
export const serviceArt = {
  agents(c, x, y, w, h, t) {
    const labels = ['REQUEST', 'ORGANIZE', 'REVIEW', 'READY'];
    const gap = 26, nodeW = (w - gap * 3) / 4, nodeH = Math.min(118, h * .62), top = y + (h - nodeH) / 2;
    const phase = (t * .8) % 5.2; // a packet crosses one node per ~1.25s, then rests
    labels.forEach((label, i) => {
      const nx = x + i * (nodeW + gap), lit = phase >= i * 1.25;
      c.fillStyle = lit ? ORANGE : DIM; round(c, nx, top, nodeW, nodeH, 14); c.fill();
      c.fillStyle = lit ? BG : MUTED; c.font = `700 40px ${CONDENSED}`;
      c.fillText(phase >= (i + 1) * 1.25 || (i === 3 && lit) ? '✓' : pad(i + 1), nx + 22, top + 18);
      c.font = `600 21px ${BODY}`; c.fillText(label, nx + 22, top + nodeH - 40);
      if (i < 3) {
        const ax = nx + nodeW + 3, ay = top + nodeH / 2;
        c.fillStyle = LINE; c.fillRect(ax, ay - 1, gap - 6, 3);
        const travel = clamp01((phase - i * 1.25 - .55) / .7);
        if (travel > 0 && travel < 1) { c.fillStyle = '#ffd0b4'; c.beginPath(); c.arc(ax + travel * (gap - 6), ay, 7, 0, Math.PI * 2); c.fill(); }
      }
    });
  },
  strategy(c, x, y, w, h, t) {
    const pw = Math.min(w * .62, 470), ph = h - 20, px = x + 46, py = y + 6;
    c.strokeStyle = LINE; c.lineWidth = 2; c.strokeRect(px, py, pw, ph);
    c.fillStyle = 'rgba(233,108,55,.16)'; c.fillRect(px, py, pw / 2, ph / 2);
    c.fillStyle = MUTED; c.font = `600 18px ${BODY}`;
    c.fillText('EFFORT →', px + pw - 96, py + ph + 6);
    c.save(); c.translate(px - 30, py + 110); c.rotate(-Math.PI / 2); c.fillText('PAYOFF →', 0, 0); c.restore();
    const dots = [[.18, .2], [.72, .3], [.32, .66], [.84, .78], [.12, .42], [.58, .14], [.44, .48]];
    const shown = Math.floor((t * 1.6) % 11);
    dots.forEach(([dx, dy], i) => {
      if (i >= shown) return;
      const best = dx < .5 && dy < .5;
      c.fillStyle = best ? ORANGE : MUTED; c.beginPath(); c.arc(px + dx * pw, py + dy * ph, best ? 12 : 9, 0, Math.PI * 2); c.fill();
    });
    const rx = px + pw + 40, rw = x + w - rx;
    if (rw > 120) {
      c.fillStyle = INK; c.font = `600 24px ${CONDENSED}`; c.fillText('RANKED ROADMAP', rx, py);
      const ranked = dots.map((d, i) => ({ i, s: (1 - d[0]) + (1 - d[1]) })).filter(d => d.i < shown).sort((a, b) => b.s - a.s).slice(0, 4);
      ranked.forEach((d, row) => {
        c.fillStyle = row === 0 ? ORANGE : DIM; round(c, rx, py + 44 + row * 40, rw * (1 - row * .16), 26, 6); c.fill();
        c.fillStyle = row === 0 ? BG : MUTED; c.font = `600 17px ${BODY}`; c.fillText(pad(row + 1), rx + 10, py + 49 + row * 40);
      });
    }
  },
  rag(c, x, y, w, h, t) {
    const docs = 3, dw = 112, dh = 140;
    for (let i = 0; i < docs; i++) {
      const dx = x + 20 + i * 26, dy = y + 10 + i * 18;
      c.fillStyle = i === docs - 1 ? '#4b4a51' : DIM; round(c, dx, dy, dw, dh, 10); c.fill();
      c.fillStyle = '#6c6a72'; for (let l = 0; l < 5; l++) c.fillRect(dx + 16, dy + 24 + l * 20, dw - 32 - (l % 2) * 26, 6);
    }
    const qx = x + 250, qw = w - 250;
    const query = 'Ask your own documents…', typed = Math.floor(clamp01(((t % 7) - .2) / 1.6) * query.length);
    c.strokeStyle = LINE; c.lineWidth = 2; round(c, qx, y + 6, qw, 50, 25); c.stroke();
    c.fillStyle = INK; c.font = `500 22px ${BODY}`; c.fillText(query.slice(0, typed) + ((t * 2) % 2 < 1 && typed < query.length ? '|' : ''), qx + 24, y + 19);
    const answer = clamp01(((t % 7) - 2.1) / 2.4);
    if (answer > 0) {
      for (let p = 0; p < 4; p++) {
        const k = clamp01(((t % 7) - 1.9 - p * .12) / .8), sx = x + 132 + 26 * 2, sy = y + 80;
        c.fillStyle = `rgba(233,108,55,${.85 * (1 - k)})`; c.beginPath(); c.arc(sx + (qx + 60 - sx) * k, sy + (y + 100 - sy) * k + Math.sin(k * Math.PI) * -30, 6, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = DIM; round(c, qx, y + 74, qw, h - 84, 12); c.fill();
      const lines = 4;
      for (let l = 0; l < lines; l++) { c.fillStyle = '#8d8a93'; c.fillRect(qx + 22, y + 98 + l * 26, (qw - 44 - (l === lines - 1 ? 120 : 0)) * clamp01(answer * lines - l), 9); }
      if (answer >= 1) { c.fillStyle = ORANGE; round(c, qx + 22, y + h - 46, 120, 28, 14); c.fill(); c.fillStyle = BG; c.font = `600 16px ${BODY}`; c.fillText('2 SOURCES', qx + 38, y + h - 40); }
    }
  },
  build(c, x, y, w, h, t) {
    const lines = ['const idea = await discover();', 'const project = {', '  strategy: "make it useful",', '  design: "make it human",', '  build: "make it work",', '};', 'await team.ship(project);'];
    const total = lines.join('').length, typed = Math.floor(clamp01((t % 8) / 5.5) * total);
    let left = typed; c.font = `22px "IBM Plex Mono", monospace`;
    const lh = Math.min(30, h / lines.length);
    lines.forEach((line, i) => {
      const shown = line.slice(0, Math.max(0, left)); left -= line.length;
      c.fillStyle = '#78716b'; c.fillText(pad(i + 1), x + 4, y + i * lh);
      c.fillStyle = i === 0 || i === lines.length - 1 ? '#e9a071' : '#c7bba7'; c.fillText(shown, x + 54, y + i * lh);
      if (left < 0 && left > -line.length - 1 && (t * 2) % 2 < 1) c.fillRect(x + 54 + c.measureText(shown).width + 2, y + i * lh, 11, 22);
    });
    if (typed >= total) { c.fillStyle = '#7bd38f'; c.font = `600 20px ${BODY}`; c.fillText('✓ shipped', x + w - 130, y + h - 28); }
  },
  video(c, x, y, w, h, t) {
    const prevW = Math.min(300, w * .38), prevH = h - 10;
    const clips = [['#b8672a', .0, .3], ['#0e8c8c', .3, .55], ['#e0437a', .55, .78], ['#2f6fe8', .78, 1]];
    const play = (t % 6) / 6, current = clips.find(([, a, b]) => play >= a && play < b) || clips[0];
    const grad = c.createLinearGradient(x, y, x + prevW, y + prevH);
    grad.addColorStop(0, current[0]); grad.addColorStop(1, BG);
    c.fillStyle = grad; round(c, x, y, prevW, prevH, 10); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(x + prevW / 2 - 16, y + prevH / 2 - 20); c.lineTo(x + prevW / 2 + 22, y + prevH / 2); c.lineTo(x + prevW / 2 - 16, y + prevH / 2 + 20); c.fill();
    const tx = x + prevW + 30, tw = w - prevW - 30;
    for (let track = 0; track < 2; track++) clips.forEach(([color, a, b], i) => {
      c.fillStyle = track ? DIM : color; round(c, tx + a * tw + 2, y + 12 + track * 52, (b - a) * tw - 4, 40, 6); c.fill();
      if (track) { c.fillStyle = '#6c6a72'; for (let k = 0; k < 9; k++) c.fillRect(tx + a * tw + 12 + k * ((b - a) * tw - 24) / 9, y + 82 - Math.abs(Math.sin(i * 3 + k)) * 14, 4, Math.abs(Math.sin(i * 3 + k)) * 28 + 2); }
    });
    for (let k = 0; k < 40; k++) { const v = Math.abs(Math.sin(k * .7 + t * 3)) * .8 + .2; c.fillStyle = LINE; c.fillRect(tx + k * tw / 40, y + h - 30 - v * 30, tw / 40 - 3, v * 30); }
    c.fillStyle = ORANGE; c.fillRect(tx + play * tw, y, 3, h - 6);
  },
  launch(c, x, y, w, h, t) {
    const k = (t % 7) / 7, aw = Math.min(w - 60, 520), ax = x + 10;
    c.fillStyle = DIM; round(c, ax, y, aw, h - 6, 14); c.fill();
    const bar = ease(k / .18); c.fillStyle = '#4b4a51'; c.fillRect(ax, y, aw * bar, 34);
    [0, 1, 2].forEach(i => { const p = ease((k - .2 - i * .1) / .16); if (p <= 0) return; c.globalAlpha = p; c.fillStyle = i === 0 ? ORANGE : '#55545b'; round(c, ax + 22 + i * (aw - 44) / 3, y + 58 + (1 - p) * 20, (aw - 44) / 3 - 14, 80, 10); c.fill(); c.globalAlpha = 1; });
    const lines = ease((k - .5) / .15); c.fillStyle = '#6c6a72'; for (let l = 0; l < 2; l++) c.fillRect(ax + 22, y + 162 + l * 22, (aw - 160 + l * 60) * lines, 9);
    if (k > .7) {
      const pulse = 1 + Math.sin(t * 6) * .06;
      c.save(); c.translate(ax + aw + 4, y + 20); c.scale(pulse, pulse);
      c.fillStyle = '#7bd38f'; round(c, -10, -6, 92, 38, 19); c.fill(); c.fillStyle = BG; c.font = `700 22px ${CONDENSED}`; c.fillText('● LIVE', 4, 2); c.restore();
    }
  },
};

