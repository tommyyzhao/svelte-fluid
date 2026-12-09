import { buildRecipeMd } from '../../../agent-docs.js';

export const prerender = true;

export function GET() {
	return new Response(buildRecipeMd('fluid-background'), {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
