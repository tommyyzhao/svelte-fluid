import { base } from '$app/paths';
import { DEFAULT_SITE } from '../agent-docs.js';

export const prerender = true;

// /examples/* demos and /test/* harnesses stay out of search indexes.
const DISALLOW = ['/examples', '/test'];

export function GET() {
	const body = [
		'User-agent: *',
		...DISALLOW.map((p) => `Disallow: ${base}${p}`),
		'',
		`Sitemap: ${DEFAULT_SITE}/sitemap.xml`,
		''
	].join('\n');
	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
