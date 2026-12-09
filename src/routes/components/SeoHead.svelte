<script lang="ts">
	import { SITE_URL } from './seo.js';

	interface Props {
		title: string;
		description: string;
		markdownHref?: string;
		noindex?: boolean;
		jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
	}

	let { title, description, markdownHref, noindex = false, jsonLd }: Props = $props();

	const jsonLdScript = $derived.by(() => {
		if (!jsonLd) return '';
		const payload = Array.isArray(jsonLd)
			? { '@context': 'https://schema.org', '@graph': jsonLd }
			: { '@context': 'https://schema.org', ...jsonLd };
		const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
		return `<${'script'} type="application/ld+json">${safeJson}</${'script'}>`;
	});
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	{#if markdownHref}
		<link rel="alternate" type="text/markdown" href={`${SITE_URL}${markdownHref}`} />
	{/if}
	{#if noindex}
		<meta name="robots" content="noindex, nofollow" />
	{/if}
	{#if jsonLdScript}
		{@html jsonLdScript}
	{/if}
</svelte:head>
