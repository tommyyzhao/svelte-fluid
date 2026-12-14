/*
 * Zero-delay magnetic section centroid snapping for desktop homepage chapters.
 *
 * - Never hijacks `wheel` or constrains the user's native scroll velocity/inertia:
 *   fast flicks travel freely across as many sections as OS momentum carries them.
 * - Tracks live scroll velocity via RAF while scrolling and seamlessly catches
 *   decaying OS momentum the instant speed drops into the low-velocity tail
 *   (or within ~45 ms of a discrete wheel stop / native `scrollend`), handing
 *   off the residual velocity directly into a critically damped spring so there
 *   is zero dead pause before the magnetic pull engages.
 * - Immediately cancels any active spring on fresh user scroll input (new wheel
 *   gesture, direction reversal, `touchstart`, `pointerdown`, or navigation keys),
 *   while ignoring sub-pixel decaying trackpad inertia tail ticks.
 * - Respects tall sections (`height > viewport`) while scrolling inside them,
 *   and stays completely free on mobile (`<= 760px`) and `prefers-reduced-motion`.
 */

export interface ChapterMeta {
	id: string;
	label: string;
}

const STIFFNESS = 250;
const DAMPING = 2 * Math.sqrt(STIFFNESS); // critical damping: zero overshoot
/** Fallback idle settle when scroll stops abruptly (discrete mouse wheel / scrollbar release). */
const SCROLL_IDLE_MS = 45;
/** Catch decaying trackpad inertia seamlessly once speed drops below this creep (px/s). */
const INERTIA_CATCH_VELOCITY = 65;
const SNAP_EPSILON_PX = 1.5;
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

	// Live scroll velocity tracking for seamless zero-delay inertia handoff.
	let lastScrollY = 0;
	let lastScrollTs = 0;
	let scrollVel = 0; // px/s
	let peakScrollSpeed = 0;
	let watchRaf = 0;

	// Track passive wheel magnitudes so decaying trackpad inertia tails (1-3px ticks)
	// don't cancel a spring that just caught the end of the same inertia glide.
	let lastWheelAbs = 0;
	let lastWheelTime = 0;
	let lastWheelSign = 0;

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

	function stopWatcher() {
		if (watchRaf) {
			cancelAnimationFrame(watchRaf);
			watchRaf = 0;
		}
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
		stopWatcher();
		if (isAnimating) {
			stopSpring();
		}
	}

	function startSpring(targetY: number, initialVelocity = 0) {
		stopSpring();
		stopWatcher();
		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = undefined;
		animY = window.scrollY;
		// Clamp handed-off velocity so the spring stays snappy and never overshoots.
		animV = Math.max(-240, Math.min(240, initialVelocity));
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

			if (Math.abs(animY - animTargetY) < 0.6 && Math.abs(animV) < 6) {
				window.scrollTo(0, animTargetY);
				lastScrollY = animTargetY;
				scrollVel = 0;
				peakScrollSpeed = 0;
				animRaf = 0;
				isAnimating = false;
				return;
			}

			window.scrollTo(0, animY);
			lastScrollY = animY;
			animRaf = requestAnimationFrame(step);
		};

		animRaf = requestAnimationFrame(step);
	}

	function settleToNearest(handoffVelocity = 0) {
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
			peakScrollSpeed = 0;
			return;
		}

		const targetY = sectionTargetY(el);
		peakScrollSpeed = 0;
		if (Math.abs(window.scrollY - targetY) > SNAP_EPSILON_PX) {
			startSpring(targetY, handoffVelocity);
		}
	}

	function startMomentumWatcher() {
		if (watchRaf || isAnimating || touchActive || pointerHolding || !isMagneticEnabled()) return;
		const tick = (now: number) => {
			watchRaf = 0;
			if (isAnimating || touchActive || pointerHolding || !isMagneticEnabled()) return;
			const sinceScroll = now - lastScrollTs;
			// Decaying inertia tail: had meaningful speed earlier and has now slowed to a creep.
			const inDecayingTail =
				peakScrollSpeed > INERTIA_CATCH_VELOCITY * 1.5 &&
				Math.abs(scrollVel) <= INERTIA_CATCH_VELOCITY &&
				sinceScroll >= 14;
			if (inDecayingTail || sinceScroll >= SCROLL_IDLE_MS) {
				settleToNearest(inDecayingTail ? scrollVel : 0);
				return;
			}
			watchRaf = requestAnimationFrame(tick);
		};
		watchRaf = requestAnimationFrame(tick);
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

		const now = performance.now();
		const y = window.scrollY;
		const dt = Math.max(0.004, (now - lastScrollTs) / 1000);
		if (lastScrollTs > 0 && dt < 0.2) {
			const instVel = (y - lastScrollY) / dt;
			scrollVel = scrollVel * 0.35 + instVel * 0.65;
			const speed = Math.abs(scrollVel);
			if (speed > peakScrollSpeed) peakScrollSpeed = speed;
		} else {
			scrollVel = 0;
			peakScrollSpeed = 0;
		}
		lastScrollY = y;
		lastScrollTs = now;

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

		// Watch frame-by-frame to catch inertia decay with zero dead pause, plus a short
		// timer fallback in case the last scroll event happens when RAF is throttled.
		startMomentumWatcher();
		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = setTimeout(() => {
			scrollIdleTimer = undefined;
			settleToNearest(0);
		}, SCROLL_IDLE_MS);
	}

	function onScrollEnd() {
		if (isAnimating) return;
		clearTimeout(scrollIdleTimer);
		scrollIdleTimer = undefined;
		stopWatcher();
		settleToNearest(0);
	}

	function onWheel(e: WheelEvent) {
		const now = performance.now();
		const rawDy = Number.isFinite(e.deltaY) ? e.deltaY : 0;
		const dy = e.deltaMode === 1 ? rawDy * 32 : e.deltaMode === 2 ? rawDy * window.innerHeight : rawDy;
		const absDy = Math.abs(dy);
		const sign = Math.sign(dy);
		const dt = now - lastWheelTime;

		const reversed = sign !== 0 && lastWheelSign !== 0 && sign !== lastWheelSign;
		const freshGesture =
			reversed ||
			absDy >= 16 ||
			(absDy > 4 && (dt > 60 || absDy > lastWheelAbs * 1.15));

		lastWheelAbs = absDy;
		lastWheelTime = now;
		if (sign !== 0) lastWheelSign = sign;

		if (isAnimating) {
			// Ignore tiny decaying macOS trackpad inertia tail ticks (1-3px) after catching
			// the glide; yield immediately on any fresh flick or reversal.
			if (freshGesture) {
				cancelPendingSnap();
			}
			return;
		}

		if (freshGesture) {
			clearTimeout(scrollIdleTimer);
			scrollIdleTimer = undefined;
		}
	}

	function onTouchStart() {
		touchActive = true;
		cancelPendingSnap();
	}

	function onTouchEnd() {
		touchActive = false;
	}

	function onPointerDown(e: PointerEvent) {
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
		if (hadScroll && !isAnimating && isMagneticEnabled()) {
			settleToNearest(0);
		}
	}

	function onKeyDown(e: KeyboardEvent) {
		if (NAV_KEYS.has(e.key)) {
			cancelPendingSnap();
		}
	}

	function onResize() {
		cancelPendingSnap();
		lastScrollY = window.scrollY;
		const idx = nearestIndex();
		if (idx !== activeIndex) {
			activeIndex = idx;
			onActiveChange(idx);
		}
	}

	function mount() {
		lastScrollY = window.scrollY;
		lastScrollTs = performance.now();
		activeIndex = nearestIndex();
		onActiveChange(activeIndex);
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('scrollend', onScrollEnd, { passive: true });
		window.addEventListener('wheel', onWheel, { passive: true });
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
			window.removeEventListener('wheel', onWheel);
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
