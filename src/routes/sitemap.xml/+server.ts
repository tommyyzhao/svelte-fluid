import { DEFAULT_SITE } from '../agent-docs.js';

export const prerender = true;

// Canonical public pages only — unlisted preview routes (/afterglow) are excluded.
const ROUTES = [
	'/',
	'/playground',
	'/for-agents',
	'/docs',
	'/docs/components',
	'/docs/configuration',
	'/docs/shapes',
	'/docs/presets',
	'/docs/api',
	'/docs/recipes/splash-cursor',
	'/docs/recipes/fluid-background',
	'/docs/recipes/liquid-glass-buttons',
	'/docs/recipes/image-distortion-reveal'
];

export function GET() {
	const lastmod = new Date().toISOString().slice(0, 10);
	const urls = ROUTES.map(
		(r) => `\t<url><loc>${DEFAULT_SITE}${r}</loc><lastmod>${lastmod}</lastmod></url>`
	).join('\n');
	const body =
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls +
		'\n</urlset>\n';
	return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
