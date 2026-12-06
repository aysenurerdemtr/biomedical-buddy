// Hash-based routes so Back/Forward and deep links work without adding a router dependency.
//   #/                       experience homepage
//   #/explore/<sectionId>    homepage, scrolled to a section
//   #/workspace/<page>[/<param>]  existing Biomedical Buddy workspace pages
export function parseHash(hash = window.location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] === 'workspace') return { mode: 'workspace', page: parts[1] || 'overview', param: parts[2] || null };
  if (parts[0] === 'explore') return { mode: 'home', section: parts[1] || null };
  return { mode: 'home', section: null };
}

export function formatRoute(route) {
  if (route.mode === 'workspace') return `#/workspace/${route.page || 'overview'}${route.param ? `/${encodeURIComponent(route.param)}` : ''}`;
  return route.section ? `#/explore/${route.section}` : '#/';
}

export const sameRoute = (a, b) => formatRoute(a) === formatRoute(b);
