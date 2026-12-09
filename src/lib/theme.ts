/**
 * Swaps the open-source desktop CSS (98.css / XP.css / 7.css, all MIT) in and out per era.
 * Only one library stylesheet is ever active, so their global selectors never collide.
 */
import type { EraId } from './data';

const loaders: Partial<Record<EraId, () => Promise<{ default: string }>>> = {
  homestead: () => import('98.css/dist/98.css?inline'),
  '56k': () => import('98.css/dist/98.css?inline'),
  web2: () => import('xp.css/dist/XP.css?inline'),
  aero: () => import('7.css/dist/7.css?inline'),
};

let styleEl: HTMLStyleElement | null = null;
let current: EraId | null = null;

export async function applyTheme(era: EraId) {
  document.documentElement.dataset.era = era;
  if (current === era) return;
  current = era;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'era-lib-css';
    document.head.prepend(styleEl);
  }
  const load = loaders[era];
  const css = load ? (await load()).default : '';
  if (current === era) styleEl.textContent = css;
}

/** Plain pages (/sources, /guestbook) use their own styles and no OS library CSS. */
export function clearTheme(page: string) {
  document.documentElement.dataset.era = page;
  current = null;
  if (styleEl) styleEl.textContent = '';
}

/** Preload all library CSS so era switches are instant after the first paint. */
export function preloadThemes() {
  Object.values(loaders).forEach((l) => void l?.());
}
