import { INK, CREAM, PAPER, ORANGE, DISPLAY, TEXT, MONO } from './brand.js';

/** The motorcycle from the side, facing right, `w` wide, its wheels standing on y. */
export function drawBike(c, x, y, w, { body = ORANGE, line = INK, light = PAPER } = {}) {
  const s = w / 210; c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  const wheel = u => { c.strokeStyle = line; c.lineWidth = 13; c.beginPath(); c.arc(u, -39, 32, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(u, -39, 13, 0, 7); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.moveTo(u + Math.cos(a) * 13, -39 + Math.sin(a) * 13); c.lineTo(u + Math.cos(a) * 27, -39 + Math.sin(a) * 27); c.stroke(); } };
  wheel(39); wheel(171); c.lineWidth = 9; c.beginPath(); c.moveTo(171, -39); c.lineTo(143, -112); c.stroke(); c.beginPath(); c.moveTo(39, -39); c.lineTo(88, -48); c.stroke();
  c.fillStyle = line; c.beginPath(); c.roundRect(78, -74, 52, 42, 9); c.fill(); c.lineWidth = 8; c.beginPath(); c.moveTo(112, -36); c.lineTo(30, -28); c.stroke();
  c.fillStyle = body; c.beginPath(); c.moveTo(22, -92); c.quadraticCurveTo(54, -84, 74, -88); c.lineTo(92, -108); c.quadraticCurveTo(118, -124, 146, -104); c.lineTo(136, -74); c.lineTo(84, -72); c.quadraticCurveTo(50, -72, 22, -92); c.fill();
  c.fillStyle = line; c.beginPath(); c.roundRect(34, -101, 56, 11, 5); c.fill(); c.lineWidth = 6; c.beginPath(); c.moveTo(144, -112); c.lineTo(126, -122); c.stroke(); c.fillStyle = body; c.beginPath(); c.arc(156, -100, 13, 0, 7); c.fill(); c.fillStyle = light; c.beginPath(); c.arc(161, -100, 8, 0, 7); c.fill(); c.restore();
}

/** "Lost: one orange motorcycle." The poster that starts the hunt, for a canvas three wide by four high. */
export function lostPoster(c, w, h) {
  const k = w / 600; c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 8 * k; c.strokeRect(22 * k, 22 * k, w - 44 * k, h - 44 * k);
  c.textAlign = 'center'; c.fillStyle = INK; c.font = `400 ${212 * k}px ${DISPLAY}`; c.fillText('LOST', w / 2, 244 * k); drawBike(c, 108 * k, 506 * k, 384 * k);
  c.font = `400 ${62 * k}px ${DISPLAY}`; c.fillText('ONE ORANGE MOTORCYCLE', w / 2, 590 * k, w - 96 * k); c.font = `700 ${33 * k}px ${TEXT}`; c.fillText('Last seen off East 85th Street,', w / 2, 646 * k); c.fillText('down the alley by Bike Repair.', w / 2, 690 * k);
  c.fillStyle = INK; c.fillRect(22 * k, h - 84 * k, w - 44 * k, 62 * k); c.fillStyle = PAPER; c.font = `700 ${24 * k}px ${MONO}`; c.fillText('FOUND IT? TAKE IT FOR A RIDE.', w / 2, h - 44 * k, w - 80 * k); c.textAlign = 'left';
}
