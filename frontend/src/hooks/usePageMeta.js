import { useEffect } from 'react';

export const BASE_OG_IMAGE = '/NeonPurpleBMSCosmicWelcomeBanner.webp';
export const BASE_ICON = '/pwa-192x192.png';
export const THEME_COLOR = '#6366f1';
export const BACKGROUND_COLOR = '#0f172a';

function setMeta(name, content, property = false) {
  if (typeof content !== 'string') return;
  const attr = property ? 'property' : 'name';
  let meta = document.querySelector(`meta[${attr}="${name}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attr, name);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

export function usePageMeta({ title, description }) {
  useEffect(() => {
    if (title) document.title = title;

    setMeta('description', description);
    setMeta('theme-color', THEME_COLOR);
    setMeta('color-scheme', 'dark');

    setMeta('og:title', title, true);
    setMeta('og:description', description, true);
    setMeta('og:image', BASE_OG_IMAGE, true);
    setMeta('og:type', 'website', true);

    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    setMeta('twitter:image', BASE_OG_IMAGE);

    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = BASE_ICON;
  }, [title, description]);
}
