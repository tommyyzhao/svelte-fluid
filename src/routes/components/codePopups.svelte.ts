/*
 * Shared state for CK3 / Gwern-style floating, pinnable code popups.
 *
 * - Clicking a preset's Code button opens a transient floating popover anchored
 *   near the trigger (only one unpinned popover exists at a time).
 * - Clicking Pin (or dragging the window's titlebar) detaches it into a
 *   persistent, stackable multi-window that stays open while scrolling and
 *   while opening other presets' code windows.
 */

export interface CodePopupRequest {
	id: string;
	title: string;
	snippet: string;
	fullSnippet?: string;
	playgroundHref?: string;
	anchorRect?: DOMRect | { left: number; top: number; right: number; bottom: number; width: number; height: number };
}

export interface CodePopupWindow {
	id: string;
	title: string;
	snippet: string;
	fullSnippet?: string;
	playgroundHref?: string;
	x: number;
	y: number;
	pinned: boolean;
	minimized: boolean;
	tab: 'preset' | 'scaffold';
	z: number;
}

const POPUP_W = 460;
const POPUP_H = 340;
const MARGIN = 14;

let nextZ = 60;

class CodePopupStore {
	windows = $state<CodePopupWindow[]>([]);

	isOpen(id: string): boolean {
		return this.windows.some((w) => w.id === id);
	}

	isPinned(id: string): boolean {
		return this.windows.some((w) => w.id === id && w.pinned);
	}

	open(req: CodePopupRequest) {
		const existing = this.windows.find((w) => w.id === req.id);
		if (existing) {
			if (!existing.pinned) {
				this.close(req.id);
				return;
			}
			// Already pinned: unminimize and bring to front.
			existing.minimized = false;
			existing.z = ++nextZ;
			return;
		}

		// Close any other transient (unpinned) popover before opening a new one.
		this.windows = this.windows.filter((w) => w.pinned);

		const pos = this.computePosition(req.anchorRect);
		this.windows.push({
			id: req.id,
			title: req.title,
			snippet: req.snippet,
			fullSnippet: req.fullSnippet,
			playgroundHref: req.playgroundHref,
			x: pos.x,
			y: pos.y,
			pinned: false,
			minimized: false,
			tab: 'preset',
			z: ++nextZ
		});
	}

	focus(id: string) {
		const win = this.windows.find((w) => w.id === id);
		if (win) win.z = ++nextZ;
	}

	togglePin(id: string) {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		win.pinned = !win.pinned;
		win.z = ++nextZ;
		if (!win.pinned) {
			win.minimized = false;
		}
	}

	pin(id: string) {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		win.pinned = true;
		win.z = ++nextZ;
	}

	toggleMinimize(id: string) {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		win.minimized = !win.minimized;
		win.z = ++nextZ;
	}

	setTab(id: string, tab: 'preset' | 'scaffold') {
		const win = this.windows.find((w) => w.id === id);
		if (win) win.tab = tab;
	}

	move(id: string, x: number, y: number) {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
		const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
		const width = Math.min(POPUP_W, vw - MARGIN * 2);
		win.x = Math.max(MARGIN, Math.min(vw - width - MARGIN, Math.round(x)));
		win.y = Math.max(MARGIN, Math.min(vh - 54, Math.round(y)));
	}

	close(id: string) {
		this.windows = this.windows.filter((w) => w.id !== id);
	}

	closeTransient() {
		if (this.windows.some((w) => !w.pinned)) {
			this.windows = this.windows.filter((w) => w.pinned);
		}
	}

	closeTopmost() {
		const transient = this.windows.find((w) => !w.pinned);
		if (transient) {
			this.close(transient.id);
			return;
		}
		if (this.windows.length === 0) return;
		let top = this.windows[0];
		for (const w of this.windows) {
			if (w.z > top.z) top = w;
		}
		this.close(top.id);
	}

	private computePosition(
		anchor?: CodePopupRequest['anchorRect']
	): { x: number; y: number } {
		if (typeof window === 'undefined') return { x: 24, y: 24 };
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const w = Math.min(POPUP_W, vw - MARGIN * 2);
		const h = Math.min(POPUP_H, vh - MARGIN * 2);

		if (!anchor) {
			const offset = (this.windows.length % 5) * 22;
			return {
				x: Math.max(MARGIN, Math.round((vw - w) / 2) + offset),
				y: Math.max(MARGIN, Math.round((vh - h) / 2) + offset)
			};
		}

		// Prefer anchoring centered below the trigger; flip above if near viewport bottom.
		let x = anchor.left + anchor.width / 2 - w / 2;
		let y = anchor.bottom + 12;

		if (y + h > vh - MARGIN) {
			const above = anchor.top - h - 12;
			y = above >= MARGIN ? above : vh - h - MARGIN;
		}
		x = Math.max(MARGIN, Math.min(vw - w - MARGIN, x));
		y = Math.max(MARGIN, Math.min(vh - 80, y));

		return { x: Math.round(x), y: Math.round(y) };
	}
}

export const codePopups = new CodePopupStore();
