import { DEFAULT_SITE } from '../agent-docs.js';

export const prerender = true;

export function GET() {
	const body = ['User-agent: *', 'Allow: /', '', `Sitemap: ${DEFAULT_SITE}/sitemap.xml`, ''].join('\n');
	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
