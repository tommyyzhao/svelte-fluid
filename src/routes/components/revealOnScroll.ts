/*
 * Svelte action: smooth scroll-into-view reveal for inline section headers.
 *
 * Elements render visible by default (SSR, no-JS, and prefers-reduced-motion).
 * Only elements below the viewport on mount enter the `waiting` state and
 * animate cleanly to `visible` when scrolled into view.
 */

export function revealOnScroll(node: HTMLElement) {
	if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
		return;
	}
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		return;
	}

	const rect = node.getBoundingClientRect();
	// Already in or above the viewport on load: stay visible immediately.
	if (rect.top < window.innerHeight * 0.92) {
		node.dataset.reveal = 'visible';
		return;
	}

	node.dataset.reveal = 'waiting';
	const io = new IntersectionObserver(
		(entries) => {
			if (entries.some((e) => e.isIntersecting)) {
				node.dataset.reveal = 'visible';
				io.disconnect();
			}
		},
		{ threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
	);
	io.observe(node);

	return {
		destroy() {
			io.disconnect();
		}
	};
}
