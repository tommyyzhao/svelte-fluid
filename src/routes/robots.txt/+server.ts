import { DEFAULT_SITE } from '../agent-docs.js';

export const prerender = true;

const AI_CRAWLERS = [
	'OAI-SearchBot',
	'GPTBot',
	'ClaudeBot',
	'Claude-SearchBot',
	'PerplexityBot',
	'Google-Extended',
	'Applebot-Extended'
];

export function GET() {
	const blocks = [
		['User-agent: *', 'Allow: /', 'Disallow: /afterglow'].join('\n'),
		...AI_CRAWLERS.map((ua) => [`User-agent: ${ua}`, 'Allow: /', 'Disallow: /afterglow'].join('\n')),
		`Sitemap: ${DEFAULT_SITE}/sitemap.xml`,
		`# Machine-readable docs index: ${DEFAULT_SITE}/llms.txt`
	];
	return new Response(blocks.join('\n\n') + '\n', {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
