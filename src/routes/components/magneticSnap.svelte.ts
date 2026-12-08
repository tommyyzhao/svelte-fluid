/*
 * Critically damped magnetic section snapping for full-viewport chapters.
 *
 * - Each deliberate wheel/trackpad gesture advances or retreats exactly one
 *   chapter, with subtle magnetic resistance on tiny nudges.
 * - Critically damped spring physics (c = 2 * sqrt(k)) settles smoothly into
 *   dead-center with zero overshoot or bounce.
 * - Wheel events inside floating code windows (`.code-win`) pass through
 *   untouched so code blocks remain scrollable.
 * - Falls back gracefully to natural scroll on narrow viewports (<= 760px)
 *   and when `prefers-reduced-motion: reduce` is active, while still tracking
 *   which single chapter is centered so only one section header shows at a time.
 */

export interface ChapterMeta {
	id: string;
	label: string;
}

const STIFFNESS = 195;
const DAMPING = 2 * Math.sqrt(STIFFNESS); // critical damping: zero overshoot
const WHEEL_THRESHOLD = 44;
const GESTURE_COOLDOWN_MS = 460;
const IDLE_RESET_MS = 140;
const MAGNETIC_TUG_MAX = 14;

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

	let wheelAccum = 0;
	let wheelResetTimer: ReturnType<typeof setTimeout> | undefined;
	let cooldownUntil = 0;
	let lastWheelAbs = 0;
	let lastWheelTime = 0;
	let scrollSettleTimer: ReturnType<typeof setTimeout> | undefined;

	function isMagneticEnabled(): boolean {
		if (typeof window === 'undefined') return false;
		if (window.innerWidth <= 760) return false;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
		return true;
	}

	function sectionTargetY(el: HTMLElement): number {
		const rect = el.getBoundingClientRect();
		const elTop = rect.top + window.scrollY;
		// Center the chapter vertically in the viewport (clamped to document bounds).
		const centered = elTop - Math.max(0, (window.innerHeight - rect.height) / 2);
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

	function startSpring(targetY: number, initialVelocity = 0) {
		stopSpring();
		animY = window.scrollY;
		animV = initialVelocity;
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

	function goTo(index: number, instant = false) {
		const els = getElements();
		if (els.length === 0) return;
		const clamped = Math.max(0, Math.min(els.length - 1, index));
		activeIndex = clamped;
		onActiveChange(clamped);

		const targetY = sectionTargetY(els[clamped]);
		if (instant || !isMagneticEnabled()) {
			stopSpring();
			window.scrollTo({
				top: targetY,
				behavior: instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
			});
			return;
		}
		startSpring(targetY);
	}

	function onWheel(e: WheelEvent) {
		if (!isMagneticEnabled()) return;
		if (e.ctrlKey || e.metaKey) return; // preserve browser pinch-zoom

		const target = e.target as HTMLElement | null;
		// Allow scrollable code popups to scroll normally without snapping the page.
		if (target?.closest('.code-win')) return;

		e.preventDefault();

		const now = performance.now();
		const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
		const absDy = Math.abs(dy);
		const dt = now - lastWheelTime;
		lastWheelTime = now;

		// During cooldown, ignore decaying trackpad inertia tails; allow only a sharp
		// fresh gesture (rising edge after brief pause).
		if (now < cooldownUntil) {
			const isFreshImpulse = dt > 90 && absDy > lastWheelAbs * 1.6 && absDy > 24;
			lastWheelAbs = absDy;
			if (!isFreshImpulse) return;
		}
		lastWheelAbs = absDy;

		// Reset accumulation if user reverses direction or pauses.
		if (wheelAccum !== 0 && Math.sign(dy) !== Math.sign(wheelAccum)) {
			wheelAccum = 0;
		}
		wheelAccum += dy;

		clearTimeout(wheelResetTimer);

		if (Math.abs(wheelAccum) >= WHEEL_THRESHOLD) {
			const dir = Math.sign(wheelAccum);
			wheelAccum = 0;
			cooldownUntil = now + GESTURE_COOLDOWN_MS;
			const els = getElements();
			const next = Math.max(0, Math.min(els.length - 1, activeIndex + dir));
			if (next !== activeIndex) {
				goTo(next);
			} else {
				// At top/bottom boundary: spring cleanly back to home detent.
				const el = els[activeIndex];
				if (el) startSpring(sectionTargetY(el));
			}
			return;
		}

		// Subtle magnetic resistance before crossing the snap threshold.
		if (!isAnimating) {
			const els = getElements();
			const el = els[activeIndex];
			if (el) {
				const base = sectionTargetY(el);
				const frac = Math.max(-1, Math.min(1, wheelAccum / WHEEL_THRESHOLD));
				window.scrollTo(0, base + frac * MAGNETIC_TUG_MAX);
			}
		}

		wheelResetTimer = setTimeout(() => {
			wheelAccum = 0;
			if (!isAnimating && isMagneticEnabled()) {
				const els = getElements();
				const el = els[activeIndex];
				if (el) startSpring(sectionTargetY(el));
			}
		}, IDLE_RESET_MS);
	}

	function onKeyDown(e: KeyboardEvent) {
		if (!isMagneticEnabled()) return;
		const target = e.target as HTMLElement | null;
		if (target && (target.closest('input, textarea, select, [contenteditable]') || target.closest('.code-win'))) {
			return;
		}
		if (e.metaKey || e.ctrlKey || e.altKey) return;

		const els = getElements();
		if (els.length === 0) return;

		if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !target?.closest('button, a'))) {
			e.preventDefault();
			goTo(activeIndex + 1);
		} else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !target?.closest('button, a'))) {
			e.preventDefault();
			goTo(activeIndex - 1);
		} else if (e.key === 'Home') {
			e.preventDefault();
			goTo(0);
		} else if (e.key === 'End') {
			e.preventDefault();
			goTo(els.length - 1);
		}
	}

	function onScroll() {
		if (isAnimating) return;
		const idx = nearestIndex();
		if (idx !== activeIndex) {
			activeIndex = idx;
			onActiveChange(idx);
		}

		if (!isMagneticEnabled()) return;
		// If user dragged the scrollbar directly, gently snap once they let go.
		clearTimeout(scrollSettleTimer);
		scrollSettleTimer = setTimeout(() => {
			if (isAnimating || !isMagneticEnabled()) return;
			const els = getElements();
			const el = els[activeIndex];
			if (!el) return;
			const targetY = sectionTargetY(el);
			if (Math.abs(window.scrollY - targetY) > 4) {
				startSpring(targetY);
			}
		}, 160);
	}

	function onResize() {
		if (!isMagneticEnabled()) return;
		const els = getElements();
		const el = els[activeIndex];
		if (el) {
			stopSpring();
			window.scrollTo(0, sectionTargetY(el));
		}
	}

	function mount() {
		activeIndex = nearestIndex();
		onActiveChange(activeIndex);
		window.addEventListener('wheel', onWheel, { passive: false });
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onResize, { passive: true });
		return () => {
			stopSpring();
			clearTimeout(wheelResetTimer);
			clearTimeout(scrollSettleTimer);
			window.removeEventListener('wheel', onWheel);
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onResize);
		};
	}

	return { mount, goTo };
}
