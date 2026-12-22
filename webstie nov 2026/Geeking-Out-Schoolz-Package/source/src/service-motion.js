// Motion art for the services (2026-12-13; seven since Game development, 2026-12-21), in the website's warm tonal palette:
// one animated SVG per service, shared by the cards on /services/ and the hero of each
// service's own page. Plain strings, so the build renders them to static HTML.
//
// How they move (service-motion-run.js drives the timeline, services.css draws it):
// - Parts carrying data-s="n" appear at step n of a loop; data-until="m" leaves again
//   at step m; data-fx picks the entrance (pop by default, grow, fade, draw, uncover).
// - Classes sm-spin, sm-flow, sm-wave and the like are ambient CSS loops.
// - With no script, or under reduced motion, nothing moves and each art shows its
//   finished frame: every data-s part in place, every data-until part gone.
// The art is decorative: the page says everything it shows in words.

const INK = '#2B211A', PAPER = '#FBF6EC', WHITE = '#FFFDF8', PANEL = '#ECE2D0', SAND = '#DCCDB5', SOFT = '#D8C8B2';
const OR = '#F26A1B', ORD = '#D9500F', PEACH = '#F59A5B', CREAM = '#F5EEE2', MUTED = '#6B5B4E';
const TEAL = '#0E8C8C', BLUE = '#2F6FE8', GREEN = '#2EB884', PINK = '#E0437A';
const LINE = 'rgba(43,33,26,.16)';

let uid = 0;
const svg = (body, label, { box = '0 0 480 360', tick = 600, hold = 5 } = {}) => `<svg class="sm" viewBox="${box}" data-tick="${tick}" data-hold="${hold}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"'} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const s = (n, fx = '', until = 0) => ` data-s="${n}"${fx ? ` data-fx="${fx}"` : ''}${until ? ` data-until="${until}"` : ''}`;
// A fill given here goes inline: services.css sets each text class's fill, and a stylesheet
// rule beats a presentation attribute, which left cream text on the ink bubbles ink.
const text = (x, y, value, cls = 'sm-t', extra = '') => `<text x="${x}" y="${y}" class="${cls}"${extra.replace(/ fill="([^"]+)"/, ' style="fill:$1"')}>${value}</text>`;
const check = (cx, cy, color = GREEN) => `<circle cx="${cx}" cy="${cy}" r="10" fill="${color}"/><path d="M${cx - 4.5} ${cy}l3 3 6-6.5" fill="none" stroke="${WHITE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const card = (x, y, w, h, r = 16, fill = PAPER) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${LINE}"/>`;
const bar = (x, y, w, h = 7, fill = SOFT, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"${extra}/>`;

// ── 01 · Automation & agents ───────────────────────────────
// An email comes in, the agent drafts a reply that waits for a person, then the CRM updates.
function agents(label) {
  const rows = [0, 1, 2].map(i => `<circle cx="352" cy="${103 + i * 18}" r="5" fill="${SOFT}"/>${bar(364, 99 + i * 18, 72 - i * 12, 8)}`).join('');
  return svg(`
<path class="sm-wire" d="M150 120H190M290 120H330"/>
<g class="sm-flow"><circle cx="150" cy="120" r="5.5" fill="${OR}"/></g>
<g class="sm-flow sm-flow--late"><circle cx="290" cy="120" r="5.5" fill="${OR}"/></g>
${card(28, 64, 122, 112)}${text(44, 90, 'INBOX', 'sm-mono')}
<rect x="44" y="104" width="44" height="30" rx="4" fill="${WHITE}" stroke="${INK}" stroke-width="2"/><path d="M45.5 106l20.5 14 20.5-14" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
<circle cx="96" cy="104" r="10" fill="${OR}"/>${text(96, 108.5, '3', 'sm-badge', ' text-anchor="middle"')}
${bar(44, 146, 88)}${bar(44, 158, 60)}
<g class="sm-orbit"><circle cx="240" cy="120" r="62" fill="none" stroke="${OR}" stroke-opacity=".55" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round"/></g>
<circle cx="240" cy="120" r="48" fill="${INK}"/>
<g class="sm-spin"><path d="M240 96l6 18 18 6-18 6-6 18-6-18-18-6 18-6z" fill="${OR}"/></g>
${text(240, 206, 'AI AGENT', 'sm-mono', ' text-anchor="middle"')}
${card(330, 64, 122, 112)}${text(346, 90, 'CRM', 'sm-mono')}${rows}
<g${s(4, 'grow')}><rect x="340" y="150" width="104" height="18" rx="6" fill="${OR}" fill-opacity=".2"/><circle cx="352" cy="159" r="5" fill="${OR}"/>${bar(364, 155, 64, 8, ORD)}</g>
${card(28, 226, 424, 110, 18, WHITE)}
<g${s(1)}>${check(54, 256)}</g><g${s(1, 'fade')}>${text(74, 261, 'Email read and sorted')}</g>
<g${s(2, '', 3)}><circle cx="54" cy="286" r="10" fill="${OR}"/>${text(54, 291, '!', 'sm-badge', ' text-anchor="middle"')}</g><g${s(3)}>${check(54, 286)}</g>
<g${s(2, 'fade')}>${text(74, 291, 'Reply drafted for a customer')}</g>
<g${s(2, '', 3)}><rect x="324" y="272" width="114" height="28" rx="14" fill="${WHITE}" stroke="${ORD}" stroke-width="1.5"/>${text(381, 290.5, 'NEEDS YOUR OK', 'sm-chip', ` text-anchor="middle" fill="${ORD}"`)}</g>
<g${s(3)}><rect x="324" y="272" width="114" height="28" rx="14" fill="${INK}"/>${text(381, 290.5, 'APPROVED', 'sm-chip', ` text-anchor="middle" fill="${CREAM}"`)}</g>
<g${s(5)}>${check(54, 316)}</g><g${s(5, 'fade')}>${text(74, 321, 'CRM updated, follow-up set')}</g>`, label, { tick: 750, hold: 5 });
}

// ── 02 · AI audit & strategy sprint ────────────────────────
// Ideas land on an effort-payoff matrix, then the quick wins become a ranked roadmap.
function strategy(label) {
  const dots = [[200, 82, 0], [82, 92, 1], [228, 214, 0], [126, 70, 1], [78, 206, 0], [112, 124, 1], [186, 180, 0]];
  const ranks = [[160, OR], [136, SAND], [112, SAND], [88, SAND]];
  return svg(`
<g${s(8, 'fade')}>${text(40, 26, 'QUICK WINS ↓', 'sm-mono', ` fill="${ORD}"`)}</g>
<rect x="40" y="36" width="220" height="220" rx="16" fill="${PAPER}" stroke="${LINE}"/>
<path d="M56 36H150V146H40V52a16 16 0 0 1 16-16z" fill="${OR}" fill-opacity=".14"/>
<path d="M150 36V256M40 146H260" stroke="${LINE}" stroke-width="2" stroke-dasharray="4 6"/>
${text(40, 280, 'EFFORT →', 'sm-mono')}${text(26, 256, 'PAYOFF →', 'sm-mono', ' transform="rotate(-90 26 256)"')}
${dots.map(([x, y, best], i) => `<circle cx="${x}" cy="${y}" r="${best ? 11 : 8}" fill="${best ? OR : MUTED}"${best ? '' : ' fill-opacity=".45"'}${s(i + 1)}/>`).join('')}
${text(292, 62, 'RANKED ROADMAP', 'sm-mono')}
${ranks.map(([w, fill], i) => `<g${s(9 + i, 'grow')}><rect x="292" y="${80 + i * 42}" width="${w}" height="30" rx="9" fill="${fill}"/>${text(304, 100 + i * 42, `0${i + 1}`, 'sm-mono', ` fill="${INK}"`)}${bar(330, 92 + i * 42, w - 52, 6, 'rgba(43,33,26,.3)')}</g>`).join('')}
<g${s(13, 'fade')}>${check(302, 268, INK)}${text(320, 273, 'YOURS TO KEEP', 'sm-mono', ` fill="${INK}"`)}</g>`, label, { tick: 460, hold: 6 });
}

// ── 03 · Knowledge assistants (RAG) ────────────────────────
// A question, the passage that answers it, and an answer that cites its sources.
function rag(label) {
  const lines = [100, 88, 96, 70, 98, 84, 60].map((w, i) => bar(72, 104 + i * 16, w)).join('');
  return svg(`
<rect x="46" y="70" width="128" height="166" rx="12" fill="${PANEL}" stroke="${LINE}" transform="rotate(-7 110 150)"/>
<rect x="52" y="64" width="128" height="166" rx="12" fill="${PANEL}" stroke="${LINE}" transform="rotate(-3 110 150)"/>
${card(58, 58, 130, 172, 12)}
<rect x="72" y="72" width="80" height="20" rx="10" fill="${PANEL}"/>${text(80, 86, 'POLICY.PDF', 'sm-mono sm-mono--s')}
${lines}
<g class="sm-scan"><rect x="64" y="100" width="118" height="3" rx="1.5" fill="${OR}" fill-opacity=".6"/></g>
<rect x="66" y="149" width="114" height="27" rx="6" fill="${OR}" fill-opacity=".22"${s(2, 'fade')}/>
<g${s(1)}><rect x="214" y="40" width="242" height="58" rx="18" fill="${INK}"/><path d="M232 98l-6 12 16-12z" fill="${INK}"/>${text(232, 74.5, 'What’s our refund window?', 'sm-t', ` fill="${CREAM}"`)}</g>
<rect x="230" y="56" width="214" height="28" fill="${INK}"${s(1, 'uncover')}/>
<path d="M182 162C206 162 196 198 214 198" fill="none" stroke="${OR}" stroke-width="2.5" stroke-linecap="round" pathLength="1"${s(3, 'draw')}/>
<g${s(3)}>${card(214, 118, 242, 164, 18)}${text(232, 144, 'ANSWER', 'sm-mono')}</g>
${[[200, 4], [186, 4], [196, 5], [120, 5]].map(([w, n], i) => bar(232, 158 + i * 18, w, 8, SOFT, s(n, 'grow'))).join('')}
<g${s(6)}><rect x="232" y="238" width="112" height="28" rx="14" fill="${WHITE}" stroke="${OR}" stroke-width="1.5"/>${text(288, 256, 'POLICY.PDF · P4', 'sm-chip', ` text-anchor="middle" fill="${ORD}"`)}</g>
<g${s(7)}><rect x="352" y="238" width="90" height="28" rx="14" fill="${WHITE}" stroke="${OR}" stroke-width="1.5"/>${text(397, 256, 'HANDBOOK §2', 'sm-chip', ` text-anchor="middle" fill="${ORD}"`)}</g>
<g${s(8, 'fade')}><rect x="58" y="302" width="18" height="14" rx="3" fill="${INK}"/><path d="M61.5 302v-4a5.5 5.5 0 0 1 11 0v4" fill="none" stroke="${INK}" stroke-width="2.4"/>${text(88, 314, 'Only what this person is allowed to see')}</g>`, label, { tick: 620, hold: 6 });
}

// ── 04 · Software development ──────────────────────────────
// Code is written, a site and an app take shape, tests pass, and it ships.
function build(label) {
  const code = [[0, 96, OR], [0, 140, '#E3D6C6'], [14, 110, PEACH], [14, 128, '#E3D6C6'], [28, 80, '#9C8B7C'], [14, 100, PEACH], [0, 60, '#E3D6C6'], [0, 120, OR]];
  return svg(`
<rect x="24" y="52" width="206" height="244" rx="16" fill="${INK}"/>
${[44, 58, 72].map(x => `<circle cx="${x}" cy="72" r="4" fill="#5A4A3E"/>`).join('')}
${code.map(([indent, w, fill], i) => `<rect x="${44 + indent}" y="${94 + i * 22}" width="${w}" height="8" rx="4" fill="${fill}"${s(i + 1, 'grow')}/>`).join('')}
<g class="sm-blink"><rect x="${44 + 124}" y="${91 + 7 * 22}" width="8" height="14" fill="${OR}"/></g>
<rect x="250" y="52" width="206" height="156" rx="14" fill="${PAPER}" stroke="${LINE}"/>
<path d="M264 52h178a14 14 0 0 1 14 14v12H250V66a14 14 0 0 1 14-14z" fill="${PANEL}"/>
${[264, 276, 288].map(x => `<circle cx="${x}" cy="65" r="3.5" fill="${SOFT}"/>`).join('')}
<g${s(3, 'fade')}><rect x="264" y="90" width="40" height="8" rx="4" fill="${INK}"/>${bar(316, 90, 18, 8)}${bar(340, 90, 18, 8)}</g>
<rect x="264" y="108" width="100" height="46" rx="8" fill="${OR}"${s(4)}/>
<rect x="264" y="164" width="46" height="30" rx="6" fill="${PANEL}"${s(5)}/>
<rect x="318" y="164" width="46" height="30" rx="6" fill="${PANEL}"${s(5)}/>
<rect x="380" y="140" width="84" height="172" rx="16" fill="${INK}"/>
<rect x="386" y="146" width="72" height="160" rx="11" fill="${WHITE}"/><rect x="410" y="150" width="24" height="5" rx="2.5" fill="#3A2D24"/>
<g${s(6, 'fade')}><rect x="394" y="164" width="40" height="7" rx="3.5" fill="${INK}"/></g>
<rect x="394" y="178" width="56" height="44" rx="7" fill="${OR}"${s(6)}/>
${[230, 250, 270].map(y => `<rect x="394" y="${y}" width="56" height="14" rx="4" fill="${PANEL}"${s(7)}/>`).join('')}
<g${s(8)}>${check(262, 236)}</g><g${s(8, 'fade')}>${text(280, 241, 'Tests passed')}</g>
<g${s(9)}><rect x="250" y="260" width="116" height="34" rx="17" fill="${INK}"/><circle cx="270" cy="277" r="5" fill="${GREEN}"/>${text(282, 282, 'Deployed', 'sm-t', ` fill="${CREAM}"`)}</g>
<g class="sm-pulse"><circle cx="270" cy="277" r="5" fill="${GREEN}"/></g>`, label, { tick: 560, hold: 6 });
}

// ── 05 · Video production ──────────────────────────────────
// An interview is recorded, clips land on the timeline, captions go on, every format out.
function video(label) {
  const id = `sm-v${++uid}`;
  const corners = [[48, 40, 1, 1], [432, 40, -1, 1], [48, 212, 1, -1], [432, 212, -1, -1]].map(([x, y, dx, dy]) => `M${x} ${y + 16 * dy}V${y}H${x + 16 * dx}`).join('');
  const wave = Array.from({ length: 48 }, (_, i) => { const h = 6 + Math.round(Math.abs(Math.sin(i * .7) * Math.cos(i * .23)) * 22); return `<rect x="${48 + i * 8}" y="${310 - h / 2}" width="4" height="${h}" rx="2" fill="${MUTED}" fill-opacity=".5" class="sm-wave" style="--i:${i}"/>`; }).join('');
  return svg(`
<defs><clipPath id="${id}"><rect x="32" y="24" width="416" height="204" rx="16"/></clipPath></defs>
<rect x="32" y="24" width="416" height="204" rx="16" fill="#3A2D24"/>
<g clip-path="url(#${id})"><g class="sm-kb">
<circle cx="368" cy="92" r="78" fill="${OR}" fill-opacity=".22"/>
<rect x="60" y="66" width="70" height="140" rx="4" fill="#4A3A2E"/>
${[[66, 80, 10, TEAL], [80, 84, 12, PEACH], [96, 78, 9, PINK], [110, 86, 12, SAND], [66, 132, 14, BLUE], [84, 128, 10, OR], [98, 134, 14, SAND]].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${44 - (y % 7)}" rx="2" fill="${c}" fill-opacity=".85"/>`).join('')}
<rect x="380" y="128" width="5" height="100" fill="#6B5B4E"/><path d="M366 128h33l-8-22h-17z" fill="${PEACH}"/>
<circle cx="238" cy="108" r="30" fill="#E3C9A8"/><path d="M170 232c0-50 30-76 68-76s68 26 68 76z" fill="${TEAL}"/>
</g></g>
<path d="${corners}" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
<g class="sm-blink sm-blink--slow"><circle cx="64" cy="58" r="6" fill="#F0453A"/></g>${text(76, 63, 'REC', 'sm-mono', ` fill="${CREAM}"`)}
<g${s(4)}><rect x="48" y="74" width="126" height="26" rx="13" fill="${OR}"/>${text(111, 91.5, '✦ AI ROUGH CUT', 'sm-chip', ` text-anchor="middle" fill="${INK}"`)}</g>
<g${s(2, 'fade')}><rect x="150" y="190" width="180" height="24" rx="6" fill="#000" fill-opacity=".6"/>${bar(166, 199, 148, 6, CREAM)}</g>
${[['16:9', 312, 42], ['9:16', 360, 42], ['1:1', 408, 30]].map(([t, x, w]) => `<g${s(5)}><rect x="${x}" y="46" width="${w}" height="22" rx="6" fill="${CREAM}" fill-opacity=".14" stroke="${CREAM}" stroke-opacity=".6"/>${text(x + w / 2, 61, t, 'sm-chip', ` text-anchor="middle" fill="${CREAM}"`)}</g>`).join('')}
${card(32, 242, 416, 96, 14)}
${[[48, 96, OR, 1], [148, 78, TEAL, 1], [230, 104, PINK, 3], [338, 94, BLUE, 3]].map(([x, w, c, n]) => `<rect x="${x}" y="256" width="${w}" height="26" rx="6" fill="${c}"${s(n, 'grow')}/>`).join('')}
${wave}
<g class="sm-play"><path d="M42 246h12l-6 8z" fill="${ORD}"/><rect x="47" y="250" width="2.5" height="82" fill="${ORD}"/></g>`, label, { tick: 800, hold: 5 });
}

// ── 06 · AI products ───────────────────────────────────────
// Idea, sketch, prototype, product: then it goes live and people arrive.
function launch(label) {
  const nodes = [[70, 'IDEA'], [190, 'PROTOTYPE'], [310, 'MVP'], [410, 'LIVE']];
  const people = [[78, 96, BLUE, 8], [402, 128, PINK, 8], [74, 212, TEAL, 9], [406, 236, OR, 9]];
  return svg(`
<rect x="70" y="314" width="340" height="4" rx="2" fill="${SAND}"/>
${[[70, 120, 2], [190, 120, 4], [310, 100, 6]].map(([x, w, n]) => `<rect x="${x}" y="314" width="${w}" height="4" rx="2" fill="${OR}"${s(n, 'grow')}/>`).join('')}
${nodes.map(([x, t], i) => `<circle cx="${x}" cy="316" r="10" fill="${PAPER}" stroke="${SAND}" stroke-width="3"/><circle cx="${x}" cy="316" r="10" fill="${i === 3 ? GREEN : OR}"${s(i * 2 + 1)}/>${text(x, 346, t, 'sm-mono sm-mono--s', ' text-anchor="middle"')}`).join('')}
<g${s(1, 'fade', 3)}><rect x="120" y="36" width="240" height="232" rx="18" fill="none" stroke="${MUTED}" stroke-width="2" stroke-dasharray="7 7"/>
<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M226 172h28M230 184h20"/><path d="M240 92a28 28 0 0 0-16 51c3 2.5 5 6 5 10v3h22v-3c0-4 2-7.5 5-10a28 28 0 0 0-16-51z"/></g>
<path d="M150 214c20-8 40 8 60 0s40-8 60 0 40 8 60 0M150 238c24-6 48 6 72 0s48-6 72 0" fill="none" stroke="${SAND}" stroke-width="3" stroke-linecap="round"/></g>
<g${s(3, 'fade', 5)}><rect x="120" y="36" width="240" height="232" rx="18" fill="${PAPER}" stroke="${MUTED}" stroke-width="2"/>
<path d="M138 36h204a18 18 0 0 1 18 18v12H120V54a18 18 0 0 1 18-18z" fill="${PANEL}"/>
<g fill="none" stroke="${SOFT}" stroke-width="2" stroke-dasharray="5 5"><rect x="138" y="84" width="204" height="60" rx="8"/><rect x="138" y="156" width="96" height="62" rx="8"/><rect x="246" y="156" width="96" height="62" rx="8"/></g>${bar(138, 234, 160, 8, SOFT)}</g>
<g${s(5, 'fade')}><rect x="120" y="36" width="240" height="232" rx="18" fill="${WHITE}" stroke="${LINE}"/>
<path d="M138 36h204a18 18 0 0 1 18 18v12H120V54a18 18 0 0 1 18-18z" fill="${INK}"/>
${[138, 150, 162].map(x => `<circle cx="${x}" cy="51" r="3.5" fill="#5A4A3E"/>`).join('')}
<rect x="138" y="82" width="150" height="38" rx="14" fill="${PANEL}"/>${bar(152, 97, 110, 8, SOFT)}
<rect x="186" y="130" width="156" height="54" rx="14" fill="${OR}" fill-opacity=".16"/><path d="M204 146l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${OR}"/>${bar(222, 146, 104, 7, PEACH)}${bar(222, 160, 80, 7, PEACH)}
${[20, 32, 26, 42, 50].map((h, i) => `<rect x="${144 + i * 24}" y="${250 - h}" width="16" height="${h}" rx="4" fill="${i % 2 ? PEACH : OR}"/>`).join('')}
<rect x="282" y="222" width="60" height="28" rx="14" fill="${INK}"/></g>
<g${s(7)}><rect x="318" y="18" width="80" height="30" rx="15" fill="${GREEN}"/><circle cx="336" cy="33" r="5" fill="${INK}"/>${text(348, 38.5, 'LIVE', 'sm-chip', ` fill="${INK}"`)}</g>
<g class="sm-pulse sm-pulse--live"><circle cx="336" cy="33" r="5" fill="${INK}"/></g>
${people.map(([x, y, c, n]) => `<g${s(n)}><circle cx="${x}" cy="${y}" r="17" fill="${c}"/><circle cx="${x}" cy="${y - 4}" r="5" fill="${WHITE}"/><path d="M${x - 9} ${y + 10}a9 7 0 0 1 18 0" fill="${WHITE}"/></g>`).join('')}`, label, { tick: 700, hold: 6 });
}

// ── 07 · Game development (2026-12-21) ─────────────────────
// A level draws in, our little robot hops platform to platform collecting coins, the
// score climbs and the level is cleared. The pad underneath is the controls.
function games(label) {
  const hero = (x, y) => `<rect x="${x - 15}" y="${y - 30}" width="30" height="30" rx="9" fill="${OR}"/><rect x="${x - 10}" y="${y - 24}" width="20" height="12" rx="5" fill="${INK}"/><circle cx="${x - 4}" cy="${y - 18}" r="2.3" fill="${CREAM}"/><circle cx="${x + 4}" cy="${y - 18}" r="2.3" fill="${CREAM}"/><path d="M${x} ${y - 30}v-6" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${x}" cy="${y - 38}" r="3" fill="${PEACH}"/>`;
  const coin = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#F2B33D" stroke="${ORD}" stroke-width="2"/><path d="M${x} ${y - 4}v8" stroke="${ORD}" stroke-width="2" stroke-linecap="round"/>`;
  const score = (value, n, until) => `<g${s(n, 'fade', until)}>${text(440, 60, value, 'sm-mono', ` text-anchor="end" fill="${CREAM}"`)}</g>`;
  return svg(`
<rect x="24" y="24" width="432" height="236" rx="18" fill="${INK}"/>
${[[60, 70], [150, 58], [370, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${CREAM}" fill-opacity=".55"/>`).join('')}
${text(44, 60, 'LEVEL 1', 'sm-mono', ` fill="${PEACH}"`)}
${score('SCORE 000', 1, 4)}${score('SCORE 100', 4, 5)}${score('SCORE 200', 5, 7)}${score('SCORE 500', 7)}
<rect x="24" y="226" width="432" height="34" fill="#5A4A3E"${s(1, 'grow')}/><rect x="24" y="226" width="432" height="6" fill="${GREEN}"${s(1, 'grow')}/>
<g${s(1, 'grow')}><rect x="160" y="180" width="86" height="16" rx="5" fill="${SAND}"/><rect x="160" y="180" width="86" height="5" rx="2.5" fill="${GREEN}"/></g>
<g${s(2, 'grow')}><rect x="284" y="134" width="86" height="16" rx="5" fill="${SAND}"/><rect x="284" y="134" width="86" height="5" rx="2.5" fill="${GREEN}"/></g>
<g${s(2)}><path d="M410 226v-84" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/><path d="M412 144h26l-8 10 8 10h-26z" fill="${OR}"/></g>
<g${s(2, '', 4)}>${coin(203, 156)}</g><g${s(2, '', 5)}>${coin(327, 110)}</g>
<g${s(3, '', 4)}>${hero(86, 226)}</g>
<g${s(4, '', 5)}>${hero(203, 180)}</g>
<g${s(5, '', 6)}>${hero(327, 134)}</g>
<g${s(6)}>${hero(384, 226)}</g>
<g${s(7, 'grow')}><rect x="150" y="84" width="180" height="40" rx="20" fill="${CREAM}"/>${text(240, 109, 'LEVEL CLEAR', 'sm-chip', ` text-anchor="middle" fill="${INK}"`)}</g>
<rect x="120" y="282" width="240" height="62" rx="31" fill="${PAPER}" stroke="${LINE}"/>
<path d="M168 300v26M155 313h26" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
<rect x="216" y="309" width="20" height="8" rx="4" fill="${SOFT}"/><rect x="244" y="309" width="20" height="8" rx="4" fill="${SOFT}"/>
<circle cx="300" cy="322" r="10" fill="${SAND}"/><g class="sm-blink"><circle cx="324" cy="304" r="10" fill="${OR}"/></g>`, label, { tick: 650, hold: 6 });
}

// ── Sunny, the AI web developer in the CMS (2026-12-14) ───
// A request comes in, Sunny drafts both changes as a card, the card is applied, and the
// change is live with an Undo. Same order as the page's "Ask, review, publish".
function sunny(label) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M52 117v-6" stroke="${WHITE}" stroke-width="2.6" stroke-linecap="round" transform="rotate(${a} 52 132)"/>`).join('');
  const row = (y, chip, w, value, n) => `<g${s(n)}><rect x="108" y="${y}" width="324" height="40" rx="10" fill="${WHITE}" stroke="${LINE}"/><rect x="120" y="${y + 10}" width="${w}" height="20" rx="10" fill="${OR}" fill-opacity=".18"/>${text(120 + w / 2, y + 24, chip, 'sm-mono sm-mono--s', ` text-anchor="middle" fill="${ORD}"`)}${text(132 + w, y + 25.5, value)}</g>`;
  return svg(`
<g${s(1)}><rect x="150" y="24" width="302" height="52" rx="18" fill="${INK}"/><path d="M432 76l10 12 0-12z" fill="${INK}"/>${text(168, 55.5, 'We’re closed Dec 25. Post an alert.', 'sm-t', ` fill="${CREAM}"`)}</g>
<rect x="164" y="38" width="276" height="28" fill="${INK}"${s(1, 'uncover')}/>
<circle cx="52" cy="132" r="24" fill="${OR}"/><g class="sm-spin">${rays}</g><circle cx="52" cy="132" r="8" fill="${WHITE}"/>
<g${s(3)}>${card(88, 100, 364, 192, 18)}${text(108, 128, 'SUNNY · 2 CHANGES', 'sm-mono')}</g>
${row(142, 'ALERT', 64, 'Closed Thursday, Dec 25', 4)}
${row(194, 'CALENDAR', 86, 'Closed · Dec 25', 5)}
<g${s(6)}><rect x="108" y="248" width="112" height="28" rx="14" fill="${INK}"/>${text(164, 266.5, 'APPLY ALL', 'sm-chip', ` text-anchor="middle" fill="${CREAM}"`)}<rect x="228" y="248" width="70" height="28" rx="14" fill="${WHITE}" stroke="${INK}" stroke-width="1.5"/>${text(263, 266.5, 'SKIP', 'sm-chip', ` text-anchor="middle" fill="${INK}"`)}</g>
<g${s(7, '', 8)}><rect x="103" y="243" width="122" height="38" rx="19" fill="none" stroke="${OR}" stroke-width="2.5"/></g>
<g${s(8)}><rect x="88" y="306" width="364" height="36" rx="18" fill="${GREEN}" fill-opacity=".16"/>${check(110, 324)}${text(128, 329, 'Live on your site')}<rect x="372" y="312" width="68" height="24" rx="12" fill="${WHITE}" stroke="${INK}" stroke-width="1.5"/>${text(406, 328, 'UNDO', 'sm-chip', ` text-anchor="middle" fill="${INK}"`)}</g>`, label, { tick: 650, hold: 6 });
}

// ── Our own agents (the agents case study, 2026-12-21) ─────
// Olivia, Sunny, the website assistant and Lucia, one card each. Each does its job, then a
// person's step closes it: a task filed, a change applied, an answer that cites its pages.
// All three cards say what they did, as the page does (all Live since 2026-12-21). No real account or client.
function trio(label) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M70 63v-5" stroke="${WHITE}" stroke-width="2.4" stroke-linecap="round" transform="rotate(${a} 70 76)"/>`).join('');
  const row = (y, name, chipW, chip, chipFill, chipInk, line, n) => `${card(28, y, 424, 96, 20, y === 128 ? WHITE : PAPER)}${text(112, y + 32, name, 'sm-mono')}<g${s(n, 'fade')}>${text(112, y + 63, line)}</g><g${s(n + 1)}><rect x="${438 - chipW}" y="${y + 16}" width="${chipW}" height="24" rx="12" fill="${chipFill}"${chipFill === WHITE ? ` stroke="${INK}" stroke-width="1.5"` : ''}/>${text(438 - chipW / 2, y + 32, chip, 'sm-chip', ` text-anchor="middle" fill="${chipInk}"`)}</g>`;
  return svg(`
${row(16, 'OLIVIA · ACCOUNTS', 74, 'FILED', INK, CREAM, 'Email filed on the right account', 1)}
<circle cx="70" cy="64" r="26" fill="${INK}"/><rect x="56" y="54" width="28" height="20" rx="3" fill="none" stroke="${CREAM}" stroke-width="2"/><path d="M57 56l13 9 13-9" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linejoin="round"/>
<g${s(1)}><circle cx="90" cy="46" r="9" fill="${OR}"/>${text(90, 50.5, '1', 'sm-badge', ' text-anchor="middle"')}</g>
${row(128, 'SUNNY · WEBSITE CMS', 92, 'APPLIED', GREEN, INK, 'Alert and event, drafted as cards', 3)}
<g transform="translate(0 100)"><circle cx="70" cy="76" r="26" fill="${OR}"/><g class="sm-spin">${rays}</g><circle cx="70" cy="76" r="8" fill="${WHITE}"/></g>
${row(240, 'WEBSITE ASSISTANT', 100, 'ANSWERED', '#0B6F6F', WHITE, 'Answers from the site’s own pages', 5)}
<circle cx="70" cy="288" r="26" fill="${TEAL}"/><path d="M57 278h26a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H68l-7 6v-6h-4a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3z" fill="${WHITE}"/><g class="sm-wave">${bar(61, 285, 18, 4, TEAL)}${bar(61, 291, 11, 4, TEAL)}</g>
<g${s(7, 'grow')}><rect x="112" y="318" width="74" height="10" rx="5" fill="${TEAL}" fill-opacity=".25"/><rect x="194" y="318" width="58" height="10" rx="5" fill="${TEAL}" fill-opacity=".25"/></g>
${row(352, 'LUCIA · PROJECTS', 92, 'BRIEFED', '#1F4FB8', WHITE, 'Overdue work, first in the briefing', 8)}
<circle cx="70" cy="400" r="26" fill="#1F4FB8"/><rect x="58" y="386" width="24" height="28" rx="3" fill="none" stroke="${WHITE}" stroke-width="2"/><path d="M63 396l3 3 5-5M63 406h14" fill="none" stroke="${WHITE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`, label, { box: '0 0 480 464', tick: 700, hold: 6 });
}

export const SERVICE_ART = { agents, strategy, rag, build, video, launch, games, sunny, trio };

/** The motion art for a service tag. `label` makes it an image with that description; without one it is decorative. */
export const serviceMotion = (tag, label = '') => (SERVICE_ART[tag] || build)(label);

// ── Small line icons (24px, currentColor) ──────────────────
const P = {
  agents: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6.3 8.2l4.4 7.6M17.7 8.2l-4.4 7.6"/>',
  strategy: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M12 3.5v17M3.5 12h17"/><circle cx="7.8" cy="7.8" r="1.6" fill="currentColor"/>',
  rag: '<path d="M13 3H5v18h6M13 3l4 4v4M13 3v4h4"/><circle cx="16" cy="16.5" r="3.5"/><path d="M18.5 19l2.5 2.5"/>',
  build: '<path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
  video: '<rect x="2.5" y="6.5" width="13" height="11" rx="2"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/>',
  games: '<path d="M7.5 8h9a4.5 4.5 0 0 1 4.5 4.5v3a3 3 0 0 1-5.4 1.8L14.5 16h-5l-1.1 1.3A3 3 0 0 1 3 15.5v-3A4.5 4.5 0 0 1 7.5 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".6" fill="currentColor"/><circle cx="17.3" cy="13.5" r=".6" fill="currentColor"/>',
  launch: '<path d="M14.5 4.5c3-1.5 5.5-1.5 5.5-1.5s0 2.5-1.5 5.5L13 14l-3-3z"/><path d="M10 11l-4-.5-3 3 4.5 1M13 14l.5 4-3 3-1-4.5M7 17l-2.5 2.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6 8.5-6"/>',
  lead: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M19 8v6M16 11h6"/>',
  invoice: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  sync: '<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>',
  support: '<path d="M20 12.5a7.5 7.5 0 0 1-11.1 6.6L4 20.5l1.4-4.4A7.5 7.5 0 1 1 20 12.5z"/>',
  report: '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 21H20"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12.5h18"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  scale: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  dashboard: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  plug: '<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21"/>',
  database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9l5 3-5 3z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  vertical: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10.5 9.5l3.5 2.5-3.5 2.5z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6z"/>',
  gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><circle cx="12" cy="17" r="1.2"/>',
  swap: '<path d="M7 4L3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"/>',
  flask: '<path d="M9.5 3h5M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3.2 3.2 0 0 1 0 6.2M18 14.2c1.8.7 3 2.6 3 5.3"/>',
  school: '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c3 2.4 8 2.4 11 0V11M21.5 9v5"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  shapes: '<circle cx="8" cy="8" r="4.5"/><rect x="12" y="12" width="9" height="9" rx="1.5"/><path d="M3 21l4-7 4 7z"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>',
  approve: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 11.5l2 2 4-4"/>',
  trigger: '<path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  map: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
  // Added for the case studies (2026-12-14).
  music: '<path d="M9 18V5.5l11-2.5v12.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="15.5" r="2.5"/>',
  game: '<path d="M7 8h10a4.5 4.5 0 0 1 4.3 5.8l-1 3.4a2.2 2.2 0 0 1-3.8.8L14.5 16h-5l-2 2a2.2 2.2 0 0 1-3.8-.8l-1-3.4A4.5 4.5 0 0 1 7 8z"/><path d="M8 10.8v3M6.5 12.3h3M15.5 11.3h.01M17.2 13.3h.01"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15H17"/>',
  branch: '<circle cx="6" cy="5.5" r="2.2"/><circle cx="6" cy="18.5" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 7.7v8.6M18 10.2c0 4-6 3-11 6.3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  heart: '<path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>',
  language: '<path d="M4 5h9M8.5 3v2M6 5c.5 3.5 3 6.5 6.5 8M11 5c-.5 3.5-3 6.5-6.5 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.5-1.3.3-2.4 1.7-2.4H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7.2" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  chart: '<path d="M4 4v16h16"/><path d="M7.5 15l3.5-3.5 3 3 5-6"/><path d="M15.5 8.5H19V12"/>',
  test: '<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M9.5 14.5l2 2 3.5-3.5"/>',
};
export const glyph = (name, size = 24) => `<svg class="sv-icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.check}</svg>`;

// ── The services page's heading art: the six services in orbit around the g● mark ──
export function serviceOrbit(tags) {
  const chips = tags.map((tag, i) => {
    const a = (i / tags.length) * Math.PI * 2 - Math.PI / 2, x = 180 + Math.cos(a) * 132, y = 180 + Math.sin(a) * 132;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="sm-counter"><circle r="31" fill="${PAPER}" stroke="${LINE}"/><circle r="31" fill="none" stroke="${OR}" stroke-width="2.5" class="sm-ring" style="--i:${i}"/><g transform="translate(-15 -15) scale(1.25)" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[tag]}</g></g></g>`;
  }).join('');
  return `<svg class="sm sm-orbit-art" viewBox="0 0 360 360" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
<circle cx="180" cy="180" r="132" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
<g class="sm-orbit-slow"><circle cx="180" cy="180" r="88" fill="none" stroke="${OR}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="3 10" stroke-linecap="round"/></g>
<circle cx="180" cy="180" r="62" fill="${INK}"/>
<g transform="translate(146 162)" fill="none" stroke-width="6"><path d="M27.19 10.29A12 12 0 1 0 30 18H20" stroke="${CREAM}"/><circle cx="50" cy="18" r="12" stroke="${OR}"/></g>
<g class="sm-orbit-spin">${chips}</g>
</svg>`;
}
