import { buildApiMd } from '../../agent-docs.js';

export const prerender = true;

export function GET() {
	return new Response(buildApiMd(), {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
