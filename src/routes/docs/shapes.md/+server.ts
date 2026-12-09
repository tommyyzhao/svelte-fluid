import { buildShapesMd } from '../../agent-docs.js';

export const prerender = true;

export function GET() {
	return new Response(buildShapesMd(), {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
