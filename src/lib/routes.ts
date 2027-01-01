import type { Page } from '../types';

/**
 * Vite sets BASE_URL from the `base` option. On GitHub Pages project sites it
 * is "/sard/", while local development uses "/". Keeping routes relative to
 * that base lets the same build work from any repository path.
 */
export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/+$/, '');
export const LANDING_PATH = `${BASE_PATH}/`;

export const PAGE_PATHS: Record<Page, string> = {
  home: `${BASE_PATH}/overview`,
  files: `${BASE_PATH}/files`,
  playlists: `${BASE_PATH}/playlists`,
  catalogue: `${BASE_PATH}/catalogue`,
};

const PATH_PAGES: Record<string, Page> = {
  '/overview': 'home',
  '/files': 'files',
  '/playlists': 'playlists',
  '/catalogue': 'catalogue',
};

export function pageFromPath(pathname: string): Page {
  let relative = pathname;
  if (BASE_PATH && (relative === BASE_PATH || relative.startsWith(`${BASE_PATH}/`))) {
    relative = relative.slice(BASE_PATH.length);
  }
  const clean = relative.replace(/\/+$/, '') || '/';
  return PATH_PAGES[clean] ?? 'home';
}

export function isLandingPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === (BASE_PATH || '/');
}
