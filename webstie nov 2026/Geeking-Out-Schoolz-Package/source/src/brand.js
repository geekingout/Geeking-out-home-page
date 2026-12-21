// The Geeking Out brand as the 3D studio draws it: the home page's colors and faces
// (landing.css) and the GO mark (web-chrome.js), for canvases, signs and materials.

export const INK = '#2B211A', CREAM = '#F5EEE2', PAPER = '#FBF6EC', PANEL = '#ECE2D0', ORANGE = '#F26A1B', LABEL = '#A83A08', MUTED = '#6B5B4E';
export const DISPLAY = 'Anton, "Arial Narrow", Impact, sans-serif', TEXT = 'Manrope, "Helvetica Neue", Arial, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';

/** Width of the GO mark at a given height. */
export const markWidth = height => height * 62 / 30;

/** Draws the GO mark with its top left corner at x, y. On a dark ground pass `g: CREAM`. */
export function drawMark(c, x, y, height, { g = INK, o = ORANGE } = {}) {
  c.save(); c.translate(x, y); c.scale(height / 30, height / 30); c.translate(-3, -3); c.lineWidth = 6; c.lineCap = 'butt'; c.lineJoin = 'miter';
  c.strokeStyle = g; c.beginPath(); c.arc(18, 18, 12, -.698, 0, true); c.lineTo(20, 18); c.stroke();
  c.strokeStyle = o; c.beginPath(); c.arc(50, 18, 12, 0, Math.PI * 2); c.stroke(); c.restore();
}

/** The same mark for HTML. */
export const markSVG = (height, { g = INK, o = ORANGE } = {}) => `<svg class="go-mark" aria-hidden="true" width="${Math.round(markWidth(height))}" height="${height}" viewBox="3 3 62 30" fill="none" stroke-width="6"><path d="M27.19 10.29A12 12 0 1 0 30 18H20" stroke="${g}"/><circle cx="50" cy="18" r="12" stroke="${o}"/></svg>`;

/** The faces the canvases are painted with, asked for up front: nothing repaints a sign later. */
// Safari runs the store before the font stylesheet has arrived, and load() then finds no such face and
// resolves at once: wait for the sheet, or the signs are painted in Arial and stay that way.
export const fontSheet = () => new Promise(done => {
  const link = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
  if (!link || link.sheet) return done();
  link.addEventListener('load', done, { once: true }); link.addEventListener('error', done, { once: true });
});
export const brandFonts = () => fontSheet().then(() => Promise.all([`400 40px ${DISPLAY}`, `500 20px ${TEXT}`, `700 20px ${TEXT}`, `700 20px ${MONO}`, '600 40px "Barlow Condensed"', '500 20px Barlow'].map(font => document.fonts.load(font))));
