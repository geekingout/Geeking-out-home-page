// When the first-visit welcome card appears. Kept apart from welcome.js (which
// imports CSS) so the node test runner can load it.
import { panelFromURL } from './game-routes.js';

export const WELCOME_KEY = 'geeking-out-welcomed';

/** Home route, first visit, no tour link: the only time the card appears. `?welcome=1` forces it. */
export function shouldShowWelcome({ pathname = '/', hash = '', search = '', remembered = null } = {}) {
  const params = new URLSearchParams(search);
  if (params.get('welcome') === '1') return true;
  if (remembered) return false;
  if (params.get('tour') === '1') return false;
  return panelFromURL(pathname, hash) === null;
}
