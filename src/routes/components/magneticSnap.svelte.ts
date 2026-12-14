/*
 * Natural-scroll magnetic section centroid snapping for desktop homepage chapters.
 *
 * - Never hijacks `wheel` or constrains the user's native scroll velocity/inertia:
 *   fast flicks travel freely across as many sections as OS momentum carries them.
 * - Once natural scrolling comes to rest (`scrollend`, with an idle debounce fallback
 *   for browsers without `scrollend`), smoothly settles to the nearest chapter's
 *   vertical centroid with a critically damped spring (zero overshoot).
 * - Immediately cancels any active spring on the first frame of new user input
 *   (`wheel`, `touchstart`, `pointerdown`, or navigation keys).
 * - Respects tall sections (`height > viewport`) while scrolling inside them so users
 *   are never yanked away from multi-row content, and stays completely free on mobile
 *   (`<= 760px`) and `prefers-reduced-motion: reduce`.
 */

export interface ChapterMeta {
	id: string;
	label: string;
}

const STIFFNESS = 185;
const DAMPING = 2 * Math.sqrt(STIFFNESS); // critical damping: zero overshoot
const SCROLL_IDLE_MS = 180;
const SNAP_EPSILON_PX = 2;
const TALL_SECTION_MARGIN_PX = 24;
const NAV_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

export function createMagneticChapters(
	getElements: () => HTMLElement[],
	onActiveChange: (index: number) => void
) {
	let activeIndex = 0;
	let animRaf = 0;
	let animTargetY = 0;
	let animY = 0;
	let animV = 0;
	let lastTs = 0;
	let isAnimating = false;

	let touchActive = false;
	let pointerHolding = false;
	let scrolledWhileHolding = false;
	let scrollIdleTimer: ReturnType<typeof setTimeout> | undefined;

	function isMagneticEnabled(): boolean {
		if (typeof window === 'undefined') return false;
		if (window.innerWidth <= 760) return false;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
		return true;
	}

	function sectionTargetY(el: HTMLElement): number {
		const rect = el.getBoundingClientRect();
		const elTop = rect.top + window.scrollY;
		// Align the chapter's vertical centroid with the viewport centroid (clamped to document bounds).
		const centered = elTop + (rect.height - window.innerHeight) * 0.5;
		const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
		return Math.max(0, Math.min(maxScroll, Math.round(centered)));
	}

	function nearestIndex(): number {
		const els = getElements();
		if (els.length === 0) return 0;
		const viewCenter = window.innerHeight * 0.5;
		let bestIdx = 0;
		let bestDist = Infinity;
		for (let i = 0; i < els.length; i++) {
			const r = els[i].getBoundingClientRect();
			const center = r.top + r.height * 0.5;
			const dist = Math.abs(center - viewCenter);
			if (dist < bestDist) {
				bestDist = dist;
				bestIdx = i;
			}
		}
		return bestIdx;
	}

	function stopSpring() {
		if (animRaf) {
			cancelAnimationFrame(animRaf);
			animRaf = 0;
		}
		isAnimating = false;
	}

	function cancelPendingSnap() {
		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = undefined;
		if (isAnimating) {
			stopSpring();
		}
	}

	function startSpring(targetY: number) {
		stopSpring();
		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = undefined;
		animY = window.scrollY;
		animV = 0;
		animTargetY = targetY;
		lastTs = performance.now();
		isAnimating = true;

		const step = (now: number) => {
			const dt = Math.min((now - lastTs) / 1000, 0.04);
			lastTs = now;

			const disp = animY - animTargetY;
			const accel = -STIFFNESS * disp - DAMPING * animV;
			animV += accel * dt;
			animY += animV * dt;

			if (Math.abs(animY - animTargetY) < 0.6 && Math.abs(animV) < 4) {
				window.scrollTo(0, animTargetY);
				animRaf = 0;
				isAnimating = false;
				return;
			}

			window.scrollTo(0, animY);
			animRaf = requestAnimationFrame(step);
		};

		animRaf = requestAnimationFrame(step);
	}

	function settleToNearest() {
		if (isAnimating || touchActive || pointerHolding || !isMagneticEnabled()) return;
		const els = getElements();
		if (els.length === 0) return;

		const idx = nearestIndex();
		if (idx !== activeIndex) {
			activeIndex = idx;
			onActiveChange(idx);
		}

		const el = els[idx];
		if (!el) return;

		const rect = el.getBoundingClientRect();
		// Tall sections (> viewport): let the user scroll freely inside the section
		// without yanking them away from top or bottom rows.
		if (
			rect.height > window.innerHeight + TALL_SECTION_MARGIN_PX &&
			rect.top <= 16 &&
			rect.bottom >= window.innerHeight - 16
		) {
			return;
		}

		const targetY = sectionTargetY(el);
		if (Math.abs(window.scrollY - targetY) > SNAP_EPSILON_PX) {
			startSpring(targetY);
		}
	}

	function goTo(index: number, instant = false) {
		const els = getElements();
		if (els.length === 0) return;
		const clamped = Math.max(0, Math.min(els.length - 1, index));
		activeIndex = clamped;
		onActiveChange(clamped);

		const targetY = sectionTargetY(els[clamped]);
		if (instant || !isMagneticEnabled()) {
			cancelPendingSnap();
			window.scrollTo({
				top: targetY,
				behavior: instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
			});
			return;
		}
		startSpring(targetY);
	}

	function onScroll() {
		if (isAnimating) return;

		const idx = nearestIndex();
		if (idx !== activeIndex) {
			activeIndex = idx;
			onActiveChange(idx);
		}

		if (!isMagneticEnabled()) return;
		if (touchActive || pointerHolding) {
			scrolledWhileHolding = true;
			return;
		}

		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = setTimeout(() => {
			scrollIdleTimer = undefined;
			settleToNearest();
		}, SCROLL_IDLE_MS);
	}

	function onScrollEnd() {
		if (isAnimating) return;
		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = undefined;
		settleToNearest();
	}

	function onUserScrollIntent() {
		cancelPendingSnap();
	}

	function onTouchStart() {
		touchActive = true;
		onUserScrollIntent();
	}

	function onTouchEnd() {
		touchActive = false;
	}

	function onPointerDown(e: PointerEvent) {
		// Grabbing the scrollbar or starting a drag should immediately yield control.
		if (e.pointerType !== 'touch') {
			pointerHolding = true;
			scrolledWhileHolding = false;
		}
		if (isAnimating) {
			cancelPendingSnap();
		}
	}

	function onPointerUp() {
		if (!pointerHolding) return;
		const hadScroll = scrolledWhileHolding;
		pointerHolding = false;
		scrolledWhileHolding = false;
		// Only settle if the user actually dragged the scrollbar while holding.
		if (hadScroll && !isAnimating && isMagneticEnabled()) {
			clearTimeout(scrollIdleTimer);
			scrollIdleTimer = setTimeout(() => {
				scrollIdleTimer = undefined;
				settleToNearest();
			}, SCROLL_IDLE_MS);
		}
	}

	function onKeyDown(e: KeyboardEvent) {
		if (NAV_KEYS.has(e.key)) {
			onUserScrollIntent();
		}
	}

	function onResize() {
		cancelPendingSnap();
		const idx = nearestIndex();
		if (idx !== activeIndex) {
			activeIndex = idx;
			onActiveChange(idx);
		}
	}

	function mount() {
		activeIndex = nearestIndex();
		onActiveChange(activeIndex);
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('scrollend', onScrollEnd, { passive: true });
		window.addEventListener('wheel', onUserScrollIntent, { passive: true });
		window.addEventListener('touchstart', onTouchStart, { passive: true });
		window.addEventListener('touchend', onTouchEnd, { passive: true });
		window.addEventListener('touchcancel', onTouchEnd, { passive: true });
		window.addEventListener('pointerdown', onPointerDown, { passive: true });
		window.addEventListener('pointerup', onPointerUp, { passive: true });
		window.addEventListener('pointercancel', onPointerUp, { passive: true });
		window.addEventListener('keydown', onKeyDown, { passive: true });
		window.addEventListener('resize', onResize, { passive: true });
		return () => {
			cancelPendingSnap();
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('scrollend', onScrollEnd);
			window.removeEventListener('wheel', onUserScrollIntent);
			window.removeEventListener('touchstart', onTouchStart);
			window.removeEventListener('touchend', onTouchEnd);
			window.removeEventListener('touchcancel', onTouchEnd);
			window.removeEventListener('pointerdown', onPointerDown);
			window.removeEventListener('pointerup', onPointerUp);
			window.removeEventListener('pointercancel', onPointerUp);
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('resize', onResize);
		};
	}

	return { mount, goTo };
}
