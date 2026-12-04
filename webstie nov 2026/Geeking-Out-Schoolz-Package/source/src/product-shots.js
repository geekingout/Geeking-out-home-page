// Real screenshots of each product's own public website (public/images/products/).
// Captured 2026-11-14 with Puppeteer: desktop 1440×900 viewport, top 2400px clipped and
// resized to 1280 wide; mobile 390×844 at DPR 2 (first screen only). WebP, q72.
// Keyed by PRODUCTS[].name in content.ts. A product missing here keeps its illustration.
// LOOMINO.AI has no mobile shot: its live mobile layout overflows the viewport sideways.

const BASE = '/images/products/';

// height is the desktop image's pixel height at 1280 wide (mumu's page is shorter than 2400px).
const SHOTS = {
  'CAFECITO': { slug: 'cafeci', height: 2134, mobile: true },
  'SCHOOLZ': { slug: 'schoolz', height: 2134, mobile: true },
  'LOOMINO.AI': { slug: 'loomino', height: 2134, mobile: false },
  'STAFFY.IO': { slug: 'staffy', height: 2134, mobile: true },
  'KABONZO': { slug: 'kabonzo', height: 2134, mobile: true },
  'UESDAD': { slug: 'uesdad', height: 2134, mobile: true },
  'DOG KITCHEN': { slug: 'dogkitchen', height: 2134, mobile: true },
  'MUMU': { slug: 'mumu', height: 1892, mobile: true },
};

export const PRODUCT_SHOT_DESKTOP_WIDTH = 1280;
export const PRODUCT_SHOT_MOBILE_SIZE = [780, 1688];

/**
 * @param {string} name PRODUCTS[].name, e.g. 'CAFECITO'
 * @returns {{desktop: string, mobile: string|null, desktopSize: [number, number], mobileSize: [number, number]|null}|null}
 */
export function productShot(name) {
  const shot = SHOTS[name];
  if (!shot) return null;
  return {
    desktop: `${BASE}${shot.slug}-desktop.webp`,
    mobile: shot.mobile ? `${BASE}${shot.slug}-mobile.webp` : null,
    desktopSize: [PRODUCT_SHOT_DESKTOP_WIDTH, shot.height],
    mobileSize: shot.mobile ? PRODUCT_SHOT_MOBILE_SIZE : null,
  };
}
