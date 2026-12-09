import pkg from '../../../package.json' with { type: 'json' };

export const SITE_URL = 'https://svelte-fluid.dev';
export const REPO_URL = 'https://github.com/tommyyzhao/svelte-fluid';
export const NPM_URL = 'https://www.npmjs.com/package/svelte-fluid';
export const PACKAGE_VERSION: string = pkg.version;

const AUTHOR = {
	'@type': 'Person',
	name: 'Tommy Zhao',
	url: 'https://github.com/tommyyzhao'
};

export function breadcrumbGraph(items: Array<{ name: string; path: string }>): Record<string, unknown> {
	return {
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: item.name,
			item: `${SITE_URL}${item.path}`
		}))
	};
}

export function techArticleNode(opts: {
	headline: string;
	description: string;
	path: string;
}): Record<string, unknown> {
	return {
		'@type': 'TechArticle',
		headline: opts.headline,
		description: opts.description,
		url: `${SITE_URL}${opts.path}`,
		author: AUTHOR,
		isPartOf: { '@id': `${SITE_URL}/#website` },
		about: { '@id': `${SITE_URL}/#software` }
	};
}

export function howToNode(opts: {
	name: string;
	description: string;
	path: string;
	steps: Array<{ name: string; text: string }>;
}): Record<string, unknown> {
	return {
		'@type': 'HowTo',
		name: opts.name,
		description: opts.description,
		url: `${SITE_URL}${opts.path}`,
		step: opts.steps.map((s, i) => ({
			'@type': 'HowToStep',
			position: i + 1,
			name: s.name,
			text: s.text
		}))
	};
}

export function faqNode(items: Array<{ question: string; answer: string }>): Record<string, unknown> {
	return {
		'@type': 'FAQPage',
		mainEntity: items.map((q) => ({
			'@type': 'Question',
			name: q.question,
			acceptedAnswer: {
				'@type': 'Answer',
				text: q.answer
			}
		}))
	};
}

export function homeGraph(): Array<Record<string, unknown>> {
	return [
		{
			'@type': 'WebSite',
			'@id': `${SITE_URL}/#website`,
			name: 'svelte-fluid',
			url: `${SITE_URL}/`,
			description:
				'WebGL Navier-Stokes fluid simulation component library for Svelte 5 with zero runtime dependencies.'
		},
		{
			'@type': 'SoftwareSourceCode',
			'@id': `${SITE_URL}/#software`,
			name: 'svelte-fluid',
			alternateName: 'svelte-fluid WebGL fluid simulation',
			description:
				'WebGL Navier-Stokes fluid simulation for Svelte 5: interactive backgrounds, splash cursors, liquid-glass and metaball buttons, text and shape masks, reveals, image distortion, and flow scenes. Zero runtime dependencies.',
			url: `${SITE_URL}/`,
			codeRepository: REPO_URL,
			sameAs: [REPO_URL, NPM_URL],
			license: 'https://opensource.org/licenses/MIT',
			version: PACKAGE_VERSION,
			programmingLanguage: ['TypeScript', 'Svelte', 'GLSL'],
			runtimePlatform: 'WebGL2 / WebGL1 Browser',
			applicationCategory: 'DeveloperApplication',
			operatingSystem: 'Any',
			author: AUTHOR,
			offers: {
				'@type': 'Offer',
				price: '0',
				priceCurrency: 'USD'
			},
			keywords: [
				'svelte 5',
				'sveltekit',
				'webgl fluid simulation',
				'navier-stokes',
				'liquid glass button',
				'metaball button',
				'splash cursor',
				'fluid background',
				'zero dependencies'
			]
		}
	];
}
